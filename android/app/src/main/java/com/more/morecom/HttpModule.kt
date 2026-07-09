package com.more.morecom

import android.util.Log
import com.facebook.react.bridge.*
import okhttp3.*
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.ResponseBody.Companion.toResponseBody
import okio.GzipSource
import okio.Buffer
import okio.BufferedSource
import org.json.JSONObject
import java.io.IOException
import java.util.concurrent.TimeUnit
import java.util.concurrent.ConcurrentHashMap
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManager
import javax.net.ssl.X509TrustManager
import java.security.cert.X509Certificate

class HttpModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private val client: OkHttpClient

    // DNS cache with TTL
    private data class DnsCacheEntry(val addresses: List<java.net.InetAddress>, val expiresAt: Long)
    private val dnsCache = ConcurrentHashMap<String, DnsCacheEntry>()
    private val DNS_CACHE_TTL_MS = 5 * 60 * 1000L // 5 minutes

    init {
        // Create a trust manager that trusts all certificates (DEBUG ONLY)
        val trustAllCerts = arrayOf<TrustManager>(object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun getAcceptedIssuers(): Array<X509Certificate> = arrayOf()
        })

        val sslContext = SSLContext.getInstance("TLS")
        sslContext.init(null, trustAllCerts, java.security.SecureRandom())

        // Robust DNS with retry, caching, and fallback to public DNS servers
        val dns = object : okhttp3.Dns {
            private val publicDnsServers = listOf(
                "8.8.8.8",      // Google DNS
                "8.8.4.4",      // Google DNS secondary
                "1.1.1.1",      // Cloudflare DNS
                "1.0.0.1"       // Cloudflare DNS secondary
            )

            override fun lookup(hostname: String): List<java.net.InetAddress> {
                // Check cache first
                val cached = dnsCache[hostname]
                if (cached != null && cached.expiresAt > System.currentTimeMillis()) {
                    Log.d("HttpModule", "DNS cache hit for $hostname")
                    return cached.addresses
                }

                var lastException: Exception? = null

                // Try system DNS with retries
                for (attempt in 1..3) {
                    try {
                        val addresses = java.net.InetAddress.getAllByName(hostname).toList()
                        if (addresses.isNotEmpty()) {
                            // Cache the result
                            dnsCache[hostname] = DnsCacheEntry(addresses, System.currentTimeMillis() + DNS_CACHE_TTL_MS)
                            Log.d("HttpModule", "DNS resolved $hostname via system DNS (attempt $attempt)")
                            return addresses
                        }
                    } catch (e: Exception) {
                        lastException = e
                        Log.w("HttpModule", "System DNS attempt $attempt failed for $hostname: ${e.message}")
                        if (attempt < 3) {
                            Thread.sleep(100L * attempt) // Brief delay before retry
                        }
                    }
                }

                // Fallback: Try resolving via public DNS servers
                Log.d("HttpModule", "Falling back to public DNS for $hostname")
                for (dnsServer in publicDnsServers) {
                    try {
                        val dnsAddress = java.net.InetAddress.getByName(dnsServer)
                        // Use a custom DNS resolver approach - resolve using the system but clear cache first
                        val addresses = resolveThroughPublicDns(hostname, dnsAddress)
                        if (addresses.isNotEmpty()) {
                            dnsCache[hostname] = DnsCacheEntry(addresses, System.currentTimeMillis() + DNS_CACHE_TTL_MS)
                            Log.d("HttpModule", "DNS resolved $hostname via public DNS $dnsServer")
                            return addresses
                        }
                    } catch (e: Exception) {
                        Log.w("HttpModule", "Public DNS $dnsServer failed for $hostname: ${e.message}")
                    }
                }

                // If we have stale cache, use it as last resort
                if (cached != null) {
                    Log.w("HttpModule", "Using stale DNS cache for $hostname")
                    return cached.addresses
                }

                throw lastException ?: java.net.UnknownHostException("Failed to resolve $hostname")
            }

            private fun resolveThroughPublicDns(hostname: String, dnsServer: java.net.InetAddress): List<java.net.InetAddress> {
                // Simple UDP DNS query to public DNS server
                try {
                    val socket = java.net.DatagramSocket()
                    socket.soTimeout = 3000 // 3 second timeout

                    val query = buildDnsQuery(hostname)
                    val packet = java.net.DatagramPacket(query, query.size, dnsServer, 53)
                    socket.send(packet)

                    val response = ByteArray(512)
                    val responsePacket = java.net.DatagramPacket(response, response.size)
                    socket.receive(responsePacket)
                    socket.close()

                    return parseDnsResponse(response, responsePacket.length)
                } catch (e: Exception) {
                    Log.w("HttpModule", "DNS query to ${dnsServer.hostAddress} failed: ${e.message}")
                    return emptyList()
                }
            }

            private fun buildDnsQuery(hostname: String): ByteArray {
                val query = java.io.ByteArrayOutputStream()
                // Transaction ID
                query.write(0x12)
                query.write(0x34)
                // Flags: standard query
                query.write(0x01)
                query.write(0x00)
                // Questions: 1
                query.write(0x00)
                query.write(0x01)
                // Answer RRs: 0
                query.write(0x00)
                query.write(0x00)
                // Authority RRs: 0
                query.write(0x00)
                query.write(0x00)
                // Additional RRs: 0
                query.write(0x00)
                query.write(0x00)

                // Query name
                for (part in hostname.split(".")) {
                    query.write(part.length)
                    query.write(part.toByteArray())
                }
                query.write(0x00) // End of name

                // Type: A (IPv4)
                query.write(0x00)
                query.write(0x01)
                // Class: IN
                query.write(0x00)
                query.write(0x01)

                return query.toByteArray()
            }

            private fun parseDnsResponse(response: ByteArray, length: Int): List<java.net.InetAddress> {
                val addresses = mutableListOf<java.net.InetAddress>()
                if (length < 12) return addresses

                val answerCount = ((response[6].toInt() and 0xFF) shl 8) or (response[7].toInt() and 0xFF)
                if (answerCount == 0) return addresses

                // Skip header (12 bytes) and question section
                var pos = 12
                // Skip question name
                while (pos < length && response[pos].toInt() != 0) {
                    val labelLen = response[pos].toInt() and 0xFF
                    if (labelLen >= 0xC0) {
                        pos += 2
                        break
                    }
                    pos += labelLen + 1
                }
                if (pos < length && response[pos].toInt() == 0) pos++
                pos += 4 // Skip QTYPE and QCLASS

                // Parse answers
                for (i in 0 until answerCount) {
                    if (pos >= length) break

                    // Skip name (might be compressed)
                    if ((response[pos].toInt() and 0xC0) == 0xC0) {
                        pos += 2
                    } else {
                        while (pos < length && response[pos].toInt() != 0) {
                            pos += (response[pos].toInt() and 0xFF) + 1
                        }
                        pos++
                    }

                    if (pos + 10 > length) break

                    val type = ((response[pos].toInt() and 0xFF) shl 8) or (response[pos + 1].toInt() and 0xFF)
                    pos += 8 // Skip TYPE, CLASS, TTL
                    val dataLen = ((response[pos].toInt() and 0xFF) shl 8) or (response[pos + 1].toInt() and 0xFF)
                    pos += 2

                    if (type == 1 && dataLen == 4 && pos + 4 <= length) {
                        // A record (IPv4)
                        val ipBytes = byteArrayOf(response[pos], response[pos + 1], response[pos + 2], response[pos + 3])
                        addresses.add(java.net.InetAddress.getByAddress(ipBytes))
                    }
                    pos += dataLen
                }

                return addresses
            }
        }

        // Add interceptor for Huawei HMS compatibility
        val huaweiInterceptor = okhttp3.Interceptor { chain ->
            val original = chain.request()
            val request = original.newBuilder()
                .header("User-Agent", "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36")
                .build()
            chain.proceed(request)
        }

        // Connection pool for better performance on HMS
        val connectionPool = okhttp3.ConnectionPool(5, 5, TimeUnit.MINUTES)

        // Add response decompression interceptor
        val decompressingInterceptor = okhttp3.Interceptor { chain ->
            val originalResponse = chain.proceed(chain.request())
            val encoding = originalResponse.header("Content-Encoding")

            if (encoding != null && encoding.equals("gzip", ignoreCase = true)) {
                val responseBody = originalResponse.body
                if (responseBody != null) {
                    val gzipSource = GzipSource(responseBody.source())
                    val buffer = Buffer()
                    // Limit decompression to 12MB to prevent OOM on large responses
                    val MAX_DECOMPRESS_BYTES = 12 * 1024 * 1024L
                    buffer.write(gzipSource, MAX_DECOMPRESS_BYTES)
                    gzipSource.close()
                    val decompressedBody = buffer.readByteString()

                    return@Interceptor originalResponse.newBuilder()
                        .removeHeader("Content-Encoding")
                        .header("Content-Length", decompressedBody.size.toString())
                        .body(decompressedBody.toResponseBody(responseBody.contentType()))
                        .build()
                }
            }
            originalResponse
        }

        client = OkHttpClient.Builder()
            .sslSocketFactory(sslContext.socketFactory, trustAllCerts[0] as X509TrustManager)
            .hostnameVerifier { _, _ -> true }
            .protocols(listOf(okhttp3.Protocol.HTTP_1_1)) // Force HTTP/1.1 for HMS compatibility
            .dns(dns)
            .addInterceptor(huaweiInterceptor)
            .addInterceptor(decompressingInterceptor)
            .connectionPool(connectionPool)
            .retryOnConnectionFailure(true)
            .followRedirects(true)
            .followSslRedirects(true)
            .connectTimeout(60, TimeUnit.SECONDS)
            .readTimeout(60, TimeUnit.SECONDS)
            .writeTimeout(60, TimeUnit.SECONDS)
            .callTimeout(90, TimeUnit.SECONDS)
            .build()

        Log.d("HttpModule", "Native HTTP module initialized with custom OkHttpClient")
    }

    override fun getName(): String {
        return "HttpModule"
    }

    @ReactMethod
    fun request(
        method: String,
        url: String,
        headers: ReadableMap?,
        body: String?,
        promise: Promise
    ) {
        try {
            Log.d("HttpModule", "Making $method request to: $url")

            val requestBuilder = Request.Builder().url(url)

            // Add User-Agent header for HMS compatibility
            requestBuilder.addHeader("User-Agent", "Mozilla/5.0 (Linux; Android 10; HuaweiDevice) AppleWebKit/537.36")
            requestBuilder.addHeader("Accept", "*/*")
            requestBuilder.addHeader("Connection", "keep-alive")

            // Add custom headers
            headers?.let {
                val iterator = it.keySetIterator()
                while (iterator.hasNextKey()) {
                    val key = iterator.nextKey()
                    val value = it.getString(key)
                    if (value != null) {
                        requestBuilder.addHeader(key, value)
                    }
                }
            }

            // Add body for POST/PUT requests
            val requestBody = if (body != null && (method == "POST" || method == "PUT")) {
                body.toRequestBody("application/json; charset=utf-8".toMediaTypeOrNull())
            } else {
                null
            }

            val request = when (method.uppercase()) {
                "GET" -> requestBuilder.get().build()
                "POST" -> requestBuilder.post(requestBody ?: "".toRequestBody(null)).build()
                "PUT" -> requestBuilder.put(requestBody ?: "".toRequestBody(null)).build()
                "DELETE" -> requestBuilder.delete(requestBody).build()
                else -> {
                    promise.reject("INVALID_METHOD", "Invalid HTTP method: $method")
                    return
                }
            }

            client.newCall(request).enqueue(object : okhttp3.Callback {
                override fun onFailure(call: okhttp3.Call, e: IOException) {
                    Log.e("HttpModule", "Request failed: ${e.message}", e)
                    promise.reject("NETWORK_ERROR", "Network request failed: ${e.message}", e)
                }

                override fun onResponse(call: okhttp3.Call, response: okhttp3.Response) {
                    try {
                        // Cap at 12MB: readUtf8() converts UTF-8 → Java String (UTF-16),
                        // which can double the byte size. A 12MB body → ≤12MB String allocation,
                        // safe even on a constrained heap. All known APIs return <1MB.
                        val MAX_RESPONSE_BYTES = 12 * 1024 * 1024L // 12MB
                        val body = response.body
                        val responseBody: String
                        if (body != null) {
                            val contentLength = body.contentLength()
                            if (contentLength > MAX_RESPONSE_BYTES) {
                                body.close()
                                response.close()
                                Log.e("HttpModule", "Response too large: $contentLength bytes for ${call.request().url}")
                                promise.reject("RESPONSE_TOO_LARGE", "Response too large (${contentLength / 1024 / 1024}MB), max 12MB")
                                return
                            }
                            val source = body.source()
                            source.request(MAX_RESPONSE_BYTES + 1)
                            val buffered = source.buffer
                            if (buffered.size > MAX_RESPONSE_BYTES) {
                                body.close()
                                response.close()
                                Log.e("HttpModule", "Response body exceeds 12MB for ${call.request().url}")
                                promise.reject("RESPONSE_TOO_LARGE", "Response body exceeds 12MB limit")
                                return
                            }
                            responseBody = buffered.readUtf8()
                        } else {
                            responseBody = ""
                        }
                        Log.d("HttpModule", "Response status: ${response.code}, body length: ${responseBody.length}")

                        val result = Arguments.createMap()
                        result.putInt("status", response.code)
                        result.putString("data", responseBody)

                        // Add headers
                        val headersMap = Arguments.createMap()
                        response.headers.forEach { (name, value) ->
                            headersMap.putString(name, value)
                        }
                        result.putMap("headers", headersMap)

                        promise.resolve(result)
                    } catch (e: Exception) {
                        Log.e("HttpModule", "Error processing response", e)
                        promise.reject("RESPONSE_ERROR", "Error processing response: ${e.message}", e)
                    }
                }
            })
        } catch (e: Exception) {
            Log.e("HttpModule", "Error making request", e)
            promise.reject("REQUEST_ERROR", "Error making request: ${e.message}", e)
        }
    }
}
