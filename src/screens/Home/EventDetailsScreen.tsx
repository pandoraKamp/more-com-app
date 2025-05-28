import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, SafeAreaView } from 'react-native';
import { WebView } from 'react-native-webview';
import { FileDownloadEvent, ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import CookieManager from '@react-native-cookies/cookies';

import { useUserStore } from '@store';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

const languageToLocaleMap: Record<string, string> = {
  en: 'en-US',
  el: 'el-GR',
  fr: 'fr-FR',
  it: 'it-IT',
  es: 'es-ES',
  pt: 'pt-PT',
};
const EventDetailsScreen = ({ route, navigation }) => {
  const { url } = route.params;
  const webViewRef = useRef<WebView>(null);
  const [currentUrl, setCurrentUrl] = useState<string>(url);
  const { selectedLanguage, selectedCountry } = useUserStore();
  const selectedCode = selectedLanguage?.code ?? 'en';
  const localizedCode = languageToLocaleMap[selectedCode] ?? `${selectedCode}-${selectedCode.toUpperCase()}`;

  const ticketsUrl = useMemo(() => {
    return `https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}/tickets/`;
  }, [selectedLanguage, selectedCountry]);

  const onAndroidBackPress = () => {
    if (webViewRef.current) {
      webViewRef.current.goBack();
      return true;
    }
    return false;
  };

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {
    if (loadRequest.url === ticketsUrl) {
      navigation.goBack();
      return false;
    }

    if (
      loadRequest.url.includes('accounts.google.com') ||
      loadRequest.url.includes('receipt.aspx') ||
      loadRequest.url.includes('invoiceDownload.ashx')
    ) {
      // If the link fails to load we reload the WebView to avoid endless loading in the WebView
      Linking.openURL(loadRequest.url).catch(() => webViewRef.current?.reload());
      return false;
    }

    return true;
  };

  const onFileDownload = (event: FileDownloadEvent) => {
    const { downloadUrl } = event.nativeEvent;
    Linking.openURL(downloadUrl);
  };

  const onHeaderBackButtonPress = () => {
    if (currentUrl === url || currentUrl?.includes('order-details')) navigation.goBack();
    if (webViewRef.current) {
      webViewRef.current.goBack();
      return true;
    }
    return false;
  };

  const onContentProcessDidTerminate = () => webViewRef.current?.reload();

  useEffect(() => {
    if (Platform.OS === 'android') {
      BackHandler.addEventListener('hardwareBackPress', onAndroidBackPress);
      return () => {
        BackHandler.removeEventListener('hardwareBackPress', onAndroidBackPress);
      };
    }
  }, []);

  useEffect(() => {
    CookieManager.set(
      currentUrl ?? 'http://www.more.com',
      {
        name: 'AcceptedCookies',
        value: '0',
        httpOnly: false,
        secure: false,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );
    CookieManager.set(
      currentUrl ?? 'http://www.more.com',
      {
        name: 'CMSPreferredCulture',
        value: localizedCode,
        httpOnly: false,
        secure: false,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );
    // CookieManager.set(
    //   currentUrl ?? 'http://www.more.com',
    //   {
    //     name: '.Auth.Cookie',
    //     value:
    //       'Wz5Yfq-d0uSh78xaHctqK4dGY-XW8R9GhF6JKJHMqy8M4mWs_63gxKimlYg7fvaxCoc51mDBhAHsC2MOugtDTGLtExy8kmCvzZhYRZz48w1NY1nSZHp3h45DF-xT9wfzgEpatZTTh8w721L0Wrb5hvYMXcg0I9ws9c7hfI526L2FulSy54ESbfseCw3hP1zojkfsFiL9M8heNVQNlu6gZF8B1LjWZWw_51vl2sZLwFYZOzl8I35BqVpjNAfeBcQccMWDPzJeu4nGoA4TL9RV7SjZNXck5rcw-6eaSjj9gJLHtGCuNF2WF39ALIon4ofRVdYIojuaHmBBy0Ff22XKT6yilo8y8s3guTTALCjVqnd_mol8eQcmyiE09aesNkb6pF4U2oYXxvgVBxsNxnKuRHj-c65T57pzynxguVHLB681LnfMM_ouI_dzqFujXGcug1OoX8pryvaMJv2O36rebpZae16VC06Hq17Qs6k9yQMFw6jDReJvaa6QygOiOt2Uu4jhfZqbOHylhb5qQh_5g-0Q3SCHRO_rgohVuSUSlZtInbwHT9CdsBWywPULr7n0PiRpqLlPhzLaZr4Y4NHYezgivYI6m9OcAv1yBkOoDW5rshpMQfW3gq0yDyQWJHgNWaAPHE6xPdZ3x0RH6ld2WQKJCZ8Se73ivtRGmPgRROAn2020nQSWtTbMFKr1ErRHdcbIK9JEbZipn8bMtAVFTEeXwxIycfb_OUw-14YV5hrnKXfKinEo5c4eg99CLjW4AjfO1KX6vFIJaKd7Eq2Ul3G09CPVGG2N3EOi3UkRXPwF2wpIeUUmpE6C6bqGXmSIB4Q99u_DYG_8ydQayYVx_UtOsO-lIFvmB7JLEIJeorYtVsLxkJ6FdlFWA5vbDK1AbdXaSi7zoUYh9L_cQmkYP5UcclDRsF_AEsrNDv3EnUW-Hh37jVKufMCN6r0J-FHFN4ggCOBu8NqHT9eF71QilD93mmlYJVNrztMA-cPCGeLuh1kP0xbDj_QuzF9VxxiUewQlYyuRCZXmQEyaJPcMSmv6kh3554Gus9YPKqs6X9K58GqMyGACwULNPtDef3fdx25rSYhSvIfW3AgvwbmGtPHQLpG7gd5hAXgZh4lbOZPPtqovdJR54crVYIUHR_JwGKBdrQmOT0t0dNWapAAysCNUHhuka6FKQLBctpS0Pe1S8ey6oPv17d29agsLIvOSBy6TzVz92F_8cx-TKXr-1N0jCH3YLAO_4Xbx7CqFdfaJIYSzYvn5KEMU_LOO1W_HEh6PMyL-bc3mGBKFpU8x6OUfJs-gZjx2lM058QOLtkanobusC4Rb7gS7MvLwJGAB2mt8hbrOl3eb9tFsQSl-QB2M-x9UkCHXIcakFrlko6SOvu7ttgZtMDsf0LIu4BfZfDLxajPnJg3cAFYpTbaCygwrw6Ze654GvhTTZqspL_1XaBrR_nHZF0D8yuaglHjbbP6fvAB1R4ukBqeHZs7nqJ2FrmjPoozdiz5X_5KC9ppbz1soQBqIXN1WEd8GsLS-4qY0HoO18P-BBvYhQ8vsdMi0xwglUgVYyyS1NljFxvvOJ6DUv0qR1i8YMVupd4Ot00bKiDaxLGs6GdILA6bTrfkYkKTYq0AjYIgsT8hCC_k6mKS4xWukWCPJQyub2c8rUDvi5Jaa57hLCWQtpYkl2LPMlsI9drqWyDe4cuNmx1vplobf_pBljiuarEKBUizNuIDfcxsSch0DMXnRLI-IW8iHMla1D6S3L3sU58Hyk7qYJvbqj8CpIVn1YOW7SaGbbh-yfct1sj7lCF55VXIC8THQEaJgVl71ZpbXQluBjGSAdCzXHcQt_YacgH0M0zzwJd86DuKNDP32Wa6b02941xsD3GWlEkPGnDIpmHxz9vGjP7dqlCnSbmuor1cK0zZv_jVUOlTCgqcEh0PvR6g9NZQqtjV2KOqbGQ_zoKVV1PAxIZAL4_0b2t4mkOKGJ1nZiIdwnN6bSjFfS1jjsylXkk0DmcG7Ntq2Hsvilcb5EuCZWztAhLPQ2GvuggBk4nKcjO95jviefLvt4yXtg15kcfaZHl3iH-_sVIRxJRLwhFHL4fSHcj_TStSydRV5cMd8T_4TTu1j7uN55FqHe1MynceASj51Cm3PNJKR_0zihLNy3XMLkp4wTSxxWjjmJQe2PEkWWVHxGs-rEZ-8q60C1jp3rZtBVSyGQFsiuPJx9qrKGE1oiWI4hID6tcQaibZ4u3I8WTNpuVrOnRBoCKKkcCwa17So1hTgfsnSCB_-P475jjW5wyKjNbBWdvwkYbkJmgiiRtG19xkl_bJG5rxRx-euRYRXpleKlxta4-48NJx_K6G3ePA39PLWbJbLwWJ8--HHx9GffX6s1yuAJRsklLMqlii8U6P1Ji2z97sjT07sVm9KAXe_ZribZC4kiSG03py9hDvTwzDIew0jUVt2kUYzyGwwEXZCZE49orXGq4Xrr1Gq8O53Oo6ffbHyZ45iZiQS0YMPNfHmWriFNvX2WiHNdc8ogwgPvehL6Unf47GNgEzlosTiVg4ci1TMX7d4dLr4ZULS5zSwCbn9cmeBDQbSQcV9cNqfWZzx6o3nfENt9vdlyEn1zGhRnaHKeMV3eXROGsn6jdNxoBzu-UblQ-VfLLl11EYikIkfJWRMvo5UPNfZbjZUyoejkin3Zs-EgiT6OmLPO3pcG9MvQrQW7z6OVhSe_wBgpyXGkudC8eNDLu2UA7UQxZfRyCZTLO_PA_9i80D7pciRVawM6XYizjcG0qTNKKNEDuRUEQQuWewPiEAVH5cijEdgqahzaVVeeux9mtooPiXSvRknpxMd_IWpGLQh29h1A_vraJlyYy-H6-eNpSTlZoRknLVv36ea4P8hhDlXnmOuVoen1QgBSHmwnzb49CdvaFGGdiIjFutu6poWGq3LEe39y_sJl7maEF6WChzAPlu_g1C0w77qhRgltn6PNR8LxDOCaC9RxNitExC6hRJGFAfJeteh36QO6Qis0lqFk_Ah8Y2vzlf4x7ivtsB26B-ZMA7yC0qPshNTwg76qaVtBM7wfLxrlqxPiP86wjr8SEsTIEChyaDggUAtr7dfUJvfHB7XnSp5wlAxoKdd43tjmv-sGv3yIla00OnA9iYABNmVvHgQ3I3voBK8XEmXyd-scdMFkBcHd6nyOWvBBB2HWCKWWiWDf7lKSKU8AO8lQeXFl-UIBUdXQGQ2EqPOEzUtUsMXku8SoK-QLejVPk0HwimgEvdb_A18iXLVEqKdR74s2L2-58_cd2DO1wjJ4tjIGFMfNRORIExs9ldWqS4Y39jf3f1bloeDUNg6G_4WuQV_R37DqsyWatzCDhA',
    //     httpOnly: false,
    //     secure: true,
    //     domain: '.more.com',
    //     path: '/',
    //     version: '1',
    //   },
    //   true,
    // );
  }, [localizedCode]);

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <IconButton name="chevron-left" size={32} color={Theme.colors.darkBlue[900]} onPress={onHeaderBackButtonPress} />
      <WebView
        ref={webViewRef}
        source={{
          uri: currentUrl,
        }}
        javaScriptEnabled={true}
        allowFileAccess={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        allowsBackForwardNavigationGestures={true}
        onShouldStartLoadWithRequest={onOpenExternalLink}
        onFileDownload={onFileDownload}
        onNavigationStateChange={(e) => setCurrentUrl(e.url)}
        onContentProcessDidTerminate={onContentProcessDidTerminate}
        onOpenWindow={(e) => {
          const newUrl = e.nativeEvent.targetUrl;
          if (newUrl.includes('more.com')) {
            setCurrentUrl(newUrl);
            return;
          }
          Linking.openURL(newUrl).catch(() => webViewRef.current?.reload());
        }}
      />
    </SafeAreaView>
  );
};

export default EventDetailsScreen;
