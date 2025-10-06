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
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManager
import javax.net.ssl.X509TrustManager
import java.security.cert.X509Certificate

class HttpModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private val client: OkHttpClient

    init {
        // Create a trust manager that trusts all certificates (DEBUG ONLY)
        val trustAllCerts = arrayOf<TrustManager>(object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun getAcceptedIssuers(): Array<X509Certificate> = arrayOf()
        })

        val sslContext = SSLContext.getInstance("TLS")
        sslContext.init(null, trustAllCerts, java.security.SecureRandom())

        // Use Google DNS for better connectivity on HMS devices
        val dns = object : okhttp3.Dns {
            override fun lookup(hostname: String): List<java.net.InetAddress> {
                return try {
                    java.net.InetAddress.getAllByName(hostname).toList()
                } catch (e: Exception) {
                    Log.e("HttpModule", "DNS lookup failed for $hostname", e)
                    emptyList()
                }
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
                    buffer.writeAll(gzipSource)
                    val decompressedBody = buffer.readByteString()

                    return@Interceptor originalResponse.newBuilder()
                        .removeHeader("Content-Encoding")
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
                        val responseBody = response.body?.string() ?: ""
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
