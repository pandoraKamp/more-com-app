import { WebView } from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';
import { useFocusEffect } from '@react-navigation/native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { FileDownloadEvent, ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore, useUserStore } from '@store';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

const EventDetailsScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { currentUrl: url } = useUserStore();
  const { login, tokens } = useAuthStore();
  const webViewRef = useRef<WebView>(null);
  const { selectedLanguage, selectedCountry, hasAcceptedCookies } = useUserStore();
  const selectedCode = useMemo(() => selectedLanguage.code, [selectedLanguage]);
  const [currentUrl, setCurrentUrl] = useState<string>(url);
  const ticketsUrl = useMemo(() => {
    return `https://www.more.com/${selectedCountry.toLowerCase()}-${selectedCode}/tickets/`;
  }, [selectedCode, selectedCountry]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      BackHandler.addEventListener('hardwareBackPress', onAndroidBackPress);
      return () => {
        BackHandler.removeEventListener('hardwareBackPress', onAndroidBackPress);
      };
    }
  }, []);

  useEffect(() => {
    // In case the user logins during the flow
    CookieManager.set(
      currentUrl ?? 'http://www.more.com',
      {
        name: '.Auth.Cookie',
        value:
          // tokens?.accessToken
          //   ? 'SaeCYTEGAMjV2kDDrD1GDPLwGlmoAVUu7qPxdGvapDF7_BnVCVzBQ-m5Tx3uFVCHCT4Z7gTr_YLA9_hg-N05_gTtwKVRFt-N3LpwBOTclHz1z4n6qw6AM7Dv0v7UgVidUND_A_r9sgHrNvtO_mXTDoKU-Rl-dvVrluxsqCLbsjEXuMpEWrVnCD-9bBqa39ba3AxX65JNewr012LtlXrRA3uOK3eb-vry4bdRD8QXJJALUmlpsq6iwexYf5Qktq1eIMBZuPexRvmlW862yxahDzpNdY8us9DpI4Fw0hCPmWQuoU-YwBdSXGWjIHJzXCeTjJgapLyionyaBcOMJWF_EWDK0c0AZR7CertI9DY7zlSnjL_4ginpDJsKMUBGX8PS2XSAjfyEoaOERr27NeipCSG3MTqtTSHV2vxwvQUFXpg-XSHhXUMQ79YapCbb-5TKc980jXc6a21gByR-NNdr6Fgw8HatIEScZdpTwF7pM6tRRENclGi_PMtacjL1ZcXCzyRA_GNbZqJwZnEpWQ2aD79ryKQ-eK7Lte5R9ORdBvJ0fcn1t3y7gN0Z2mG0afB40J_c6hxPu5V4wTGTnt2jQDzdpUWpRbsmngmpfIDwAJKdKiI6e9nkIrrPxyTsLhF5GdFtkv-6j5WnKmTcHjVNspEiIJxQ2yx2NWH_Im7ei6ZqFbm-Cseyh5lL7RUWj9jmuLUT-rmK_2VVrSpEVY3Q8KwRk6EsE13m1nwtu4fnuaZbgJbAIFwLb-7xdg4_v4DDrCSMjbaeKzhfE19j6dMY0oxX0_FVAcyvkGn58KTv2UVFXQfIWbJWjkPEWCspvTa4KXqnzkqUXjuqXpLGFVSwoLHwCk2LdGcQtkECcbiltfYW8IXk4-H77pd6KEkMUXqEK6WfUkH_GHc8Q-7fIU03VeF_gvCDeGS-yWZDvLDmpNZDCUVuistVhlh3XR5x8QcBWPRpgZS2tt8givjySKz5tHEWgkvFpgNZ_GWhy-evZXcQFp8K57RdeyLiHh2MN0cIEUb3CUJ3tvnghjKoml_cXGTYLhShzVm0ugM5YYM-VFs5sEynZnsW_tBEmgK2_a3Z2eU9hwWUflnlPd9ruBg2wMA2ZjhvNCibhordEQX94XwSlJWC1Bcg4Vx2Q192G1-TW7kQPtQi5_c4pSVxdOAhBRZBb9jbkN1_6Ydm6mDy9PmCT0XkmR0XMvlYAW8ju9VAAxd2-d4kvU7R9Hl97ILoZU3nN817SdLkAfbD6KMmc9XGDr_tsNrwLiWrML-j4MRuXeh__6xq95ZKfKLar__VDl-ku2ElYq72NgZT8PGaiZI6FXtuTPfnniGN61eCaWdrSpPHv_kJ-LRGLf942qnOQBKvyT0OWsZcn3_mPS2eFhSCMp4UPEv0pjBOltvZqYa2tOdDwlTc9HLeka_ah9ESWpo0agpTWcGR-luuhZrV7Pdlusj3PomEPYGtpUsXRvImxlNzh8jtJiUq7gPp6CKg6elQ1IfdCo2jcY4wyM9hjdbzWyx_Xhn6RF_rmGsbycB-nKJCn_rflJxvqvoykJqfUpG1q2ybOzWKZS8Iz-Dd4MXpjc_Y92NeYTg3uR4SNI4-CLL-gnIbynDG51ioNU1jt7PTewHnsiE_sCI25H8Vfi_VWPVtYk7plY4pn2fytJ3UToG9sdoe3KpEqq2amZ4Af1DAFeIOuZlwkCPaqwQhpKtL1MDXeE8plR9ZnsMwM_13uq_DIHky9DUY4qxQWZ-F3vkVeR0lGmfs9jFZIfuV5MAVpKhdTWVVcbZi0ntDPfB1azJEJbc7zBffxNfuvWCxllfRqU8TmCtk3b-Uu8DHk9Y_ziymkQ54mvEVVojjiXX4V4zeUL1xMvFtXKVSKprOGzZGRjsYlOQZRQiv2Y8r0g0q8AjFCeKyfokwp9fNTlmk9eHpq5pmu6CU2JHK2CYtNHa0V3RU1psOUALYeyrJ0hy5FS3S3lYn-p1nRcwIX7DN3NTk6QVvCMlMEWBcza2z0oQYZpEWFiG9Z8HstkUi1a-hpFqkTWb3GPiILeo8otpUqsd3twY9aVZ_cA_6o_QO-RTmCFTEnf46LpWuNQp5uGfvJNn_CsG5N-o62-kpECIBj5gRTrA-RiEDRptELid6GtgpWYJ8mnWk_J2O6zSCgShSmPbe507bbRIlfvoA9IVXT4DMDLIZd5KZPXlaB7J-nPpqCFTNWh0c-SHtYxjhQQBTmhgAxb-WtGkSLVdUx7Z3yykJxYef98myUa6N2jgqQfVz3S7GyTgDq-2lL4CwWAZXlXHRbNz967wJY_bFbRiv7GU4eWlAGPmggLcdl1uWM03EU3jb0mdO6D9HghSepKvZJO7WaXR54za8nWelDpUysDGe5Cj9TnOBW1Bv19Son68DXCa2imfzqBodcbGKQb4irDMEIkA09FR3cIBvC6Rn_vJA2_nlSE4B1cORonN3QpkhpBYob98zZTrvDutlGj69QeGpyaemjrdyuIiccANoZZSiipmMJhB6f7jHeyHKQcVGFl3cPkFh2i7zxlAE5OtUfElrcG5xgJKVV-CSliJsuLDnMtzW9D3YW-IhXVOJgEBiK3768R-FOmYCPMDks3LSFVbseT-lxA85-K1QYejp2_ArlrPQrax-5Nvi2-HZfGEZifDLGbQZ4s73oNNISpYNYE7C-0BpcmMiKN9khVJZm97KRRsqopymNN8-efEwte1YuafjO0JYwOMMPaA_h_6MvgpLp1GxBsm4wZ_JyhmlfyetuqgLwm1HrElPlbOzIPo2gPvGZMTm1Y_0fGieZhMtRKUooqprHdGBqq7WphXBRAmgy2Ocu2yPxYHOhgjCWbIOXo7pqF2rlx7Ns-M8OI7gxrUnWfeuIbbRyMBp-drSBA47F0nxSAEa2AGYE1Gri0aYjM0upgQtozqjKgNVa4bWQ7FmNMrguwZFS4Ige4kVbWGX08mcuaWDs_-b5wT7doGck6XU3onYkgvDq_UoWHktCq-TBssrgXOX7lMqQGiC2Yg4ghk7in0d2DqP6L63PUACEA2NqpY6U9Ketge-yJ2RWyBM_VoWVQm-k1zfto6AEbp47_WDDq7uyrCMGBAdakNuKWpud_5dwXLzo9fNHgsELWDiHH-v80gWtQv7-Jhi15TFzI_VsVLM4mK2kkNBwxFor4nMa1XUjuZ5OVSQWQeuXs6I43vjBK4nBnxQisOpz-V25Uc5MHvREZ1tPFKr31DWy4PFCEvoLnixrLo1dSbhITy5tpqJt8-p0cudUVGJpCc1qDn1r_RDjQ-w3tNTgIsFQZo9L8Z75HXm7suDQ5vbHmsz3LyItZozEPUAq0WGwGLhYypmuoSblMFJztT7mYyC3iE'
          //   :
          '',
        httpOnly: false,
        secure: true,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );
    webViewRef.current?.reload();
  }, [webViewRef, tokens]);

  useEffect(() => {
    CookieManager.set(
      currentUrl ?? 'http://www.more.com',
      {
        name: 'AcceptedCookies',
        value: hasAcceptedCookies ? '1' : '0',
        httpOnly: false,
        secure: false,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );
  }, []);

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.GONE);
  });

  const onAndroidBackPress = () => {
    if (webViewRef.current) {
      webViewRef.current.goBack();
      return true;
    }
    return false;
  };

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {
    console.log('onOpenExternalLink', loadRequest.url);
    if (loadRequest.url === ticketsUrl) {
      // In case the user is redirected to the more app events page
      navigation.goBack();
      return false;
    }

    if (loadRequest.url.includes('login.more.com')) {
      // In case the user wants to login, prevent login via browser
      login();
      return false;
    }

    if (loadRequest.url.includes('terms')) {
      // In case the user wants to proceed to native terms screen
      navigation.navigate('ProfileStack', {
        screen: 'Terms',
        params: { goBackDestination: 'EventDetails' },
      });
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
    if (
      currentUrl === url ||
      currentUrl.includes('order-details') ||
      currentUrl === 'https://travel.more.com/aktoploika'
    )
      navigation.goBack();
    if (webViewRef.current) {
      webViewRef.current.goBack();
      return true;
    }
    return false;
  };

  const onContentProcessDidTerminate = () => webViewRef.current?.reload();

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <IconButton
          name="chevron-left"
          size={24}
          color={Theme.colors.darkBlue[900]}
          onPress={onHeaderBackButtonPress}
        />
      </View>
      <WebView
        ref={webViewRef}
        source={{
          uri: url ? url : currentUrl,
        }}
        javaScriptEnabled={true}
        allowFileAccess={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        allowsBackForwardNavigationGestures={true}
        onShouldStartLoadWithRequest={onOpenExternalLink}
        onFileDownload={onFileDownload}
        onContentProcessDidTerminate={onContentProcessDidTerminate}
        setSupportMultipleWindows={false}
        onNavigationStateChange={(e) => {
          if (e.url.includes('GetAppleWalletPass')) {
            return;
          }
          setCurrentUrl(e.url);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.white },
  header: { paddingTop: 28, paddingBottom: 16, paddingHorizontal: 16 },
});
export default EventDetailsScreen;
