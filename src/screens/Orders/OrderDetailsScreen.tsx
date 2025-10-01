import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import WebView from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';
import { FileDownloadEvent, ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

import { useAuthStore, useOrdersStore, useUserStore } from '@store';

import OrderDetailsHeader from './OrderDetailsHeader';

import { Theme } from '@theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const OrderDetailsScreen = ({ navigation }) => {
  const webViewRef = useRef<WebView>(null);
  const { top, bottom } = useSafeAreaInsets();
  const { login, tokens } = useAuthStore();
  const { selectedOrderUrl } = useOrdersStore();
  const [currentUrl, setCurrentUrl] = useState<string>(selectedOrderUrl);
  const [canGoBack, setCanGoBack] = useState(false);
  const { selectedLanguage, selectedCountry, hasAcceptedCookies } = useUserStore();
  const selectedCode = useMemo(() => selectedLanguage.code, [selectedLanguage]);

  useEffect(() => {
    CookieManager.set(
      'http://www.more.com',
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

  // useEffect(() => {
  //   if (tokens) {
  //     // In case the user logins during the flow
  //     CookieManager.set(
  //       currentUrl ?? 'http://www.more.com',
  //       {
  //         name: '.Auth.Cookie',
  //         value: '',

  //         // 'SONCJtPR2xZi-omjI43PlHr91J6KADnyBQNk1NX2OEswPderSxIdsj5Z-8sAhU5MohK5kxqBWigtJ_ykaGPU-Ygkvsk-cXCQ1n8tPhg2MsZrEYcdXBJBLasWJJmDMOnloFz3y2pj1IN3bddD5s_Ys99b1VK47dANVRZcqHJEcI-Zwurw3nb488JrVarFKa4FBJJR_CIOx0cc43xKZNG_a_ElUJtIRU11Bx_U-Mq6Ec7m4BDRre9xWDYD3tt3Oc5wZS05fqfMhxhOKmnI3KzewLEGY8UcweEtmnY9u7YM2Gu5AVlj8Jz_Y7LOIyys2jgmigGGKcuD3And6pL3tdN7bfMIOMdrIJfFrMp4lvMXEQZ8wXbOlU55ag62IPtzpJMYOxFgE5EIjYj_O8z-1meM0YaMK_D8VMko1vXyfEWQDSSS3ag9838vnBGQSD16ihjneCrDXwJQ3YGzDuG7TMcLsAx2_rlTW4gsBqYj91IiUiueGcW_Uiig-wqIobHvl29ePc9LN12bhpPTBfDeF6VhC3aKqYOtpjZWrx6VKlu-SpxaeUlD2RuS8X8TcMdXjB-jYlspk_JjqtldgvnH0jzg8-Y_VQAa1ADPQFhJ6j7QY6JPvPP5EhlrOSoYFvZDdwSi3YKsP8xIAAml_JtaLTj8yHtv8Fvq1CsfxaB33_IwR_4QnxQ7NYU1GNyRVU-Ts2Rou5yDqR-kJlzN29CQQzYN6NE0u879JGl81__Eg4lOMieX6tzprCA_8a2Q101q9YsVjES1t6nxN0skNmBwUQDYfXUbU7XpzCsgYg8djGxT1angvP7P8MrkxW5ShAKefd7ABDB0ylolMn2FUDFpo9rZSR_fOblZp9DJD6QRQDl7qJj1tUfBJhYs5kS3ww0fkmQkWpQ6fHpKop9U6n9RtTyK7F0TwAi2IqJjBbrVfEYMVbodo_T--jAosa4MDvTKpcmNILawV2iwmb3c0KfsXV9CMObkCSq6YOuzd9RvYIEpxa9Y7-dO8ya4Yiz9FvZQj1wOOl0mB9984La3vxDUP0eOV5Yv6jG28QGIO1WfF8CqFN6I9eYVzMclQwH-4f82-e9PYLsowgWsqfLFEYYu7LO5EJM8w7OBK_eMzXSSUD1zxfnbueYWP9yxswK1vY31qWgDnRmTYx8J4SLwFsDRlfQ5GhgDfbo2lsHirl1DEvvc1l5GxWQYafFkwjPDqSKB0SuGmBM3a6fxc5qfqmFg7HGkBoBj6j0pWPCgfhfKTSYsPAD5hHca3ZVUd417xusiO8bFzPrtQ9aHBC8vHu1MiB5IB3LvfrVnrzVdbHdpeXBkq-FuSY7EjP5NUL61n2HWtB-QLbjXRRiSBK6CsGvD-7l6zrLdwGlaRyo0eYGepFOcn57vnDvrIvFxzVxGqRbckPo5dw21E_uwTyR51zIcOmMUC8N3f9t6d8acdFXIFGlGB42JXi7fgSK7jrgJjfVtrX9sbzQISGmtasZLN9eg2YTZU0qRLBVUJP3LmT7SWhCreasfaZWhbae2lW_rphrfuP6UFPlre4CNqKj5vzD34frLaAsx5KJczBPadJoxyQ7l2hTm2fcXSs984MWOgggPDyWJrlcTRsrzawHOaycIXJI8fMzCx7P9CLjzQK2t4w9gGG9uXqWtCvJnYPusf0DDRkD__WMyabf1iXk7fZ31-g9kjPA7-RY2cPTWWDDybVcJdh4-8PN5GB2GCjEQbAmw0QDKTPh7mHleq1JH0U23_w1n0eOyho2zs_nf7jiUQ9MJy0UQc5MerptPiKoZnBlEBKsqjkBpCCwMZHqh0RftJEJvrbhcOe8Xaz5LpwIHVgEow6znBWm41t4oiJDwKT7nAVDEFHHaT7VTXGshoPKGIh8a5Ov2vWUv4cNMFNuj_HOqlFxb2_3cp8AAiEOhuwLL4QABZEjGrX9gY3QB9FLr9YFBN1pD5FoGpZArWnkMW0QVHgnIqIwUqybslfTzSWCfczYD788Sce3XgqBlYgOodj4wSj2NAXl49-3WsMw0tmQY_zNJFPpq0CAVEx1QtbBKrpxGpiLTuLuSqIQpEEXwWC8f8KM49TmwqC_JuhlW5lVFtVNwg7mmHYcwoB6U6n7j5Uzwc2YUwGPvW4rvoh3wq8dLFWcPAQjG22f8VDrHFYJ9G-MwCL6UEz52u-e9k0kuX2hyXPBgQCtUyve20A4qtbfDA3xVmG9ls95BiXynWUe3WDRptXAQzB-zLWyyJm67gAWJf2zwPKDpYHvtPHDMcEx-uHjZvcXzU1NgEDei3QnniVITDFWEMajIiJKgu9p_42O9enRPywAjkUdkCvRckJp8tCTkhCEV46IaDjSOYCAcehR2jasWdoZ9yTpiN1n8fCXDi7fioxmqIk3o9kWprte9tel9fjhEHX-370ddSHLYpXImqnvFuOJxJ7g9W6DCEdlZ37OCJ7pZjpOJ2ji9wRY01NMusE45De8lqfCsxh0OTKQ9FKM06yyrLjXHc8JinG4zUZB_i1-OuHb5TekZ04efn7zZahed2VHkZZsfCsFBrAxoRxcoXf_qv3P7PhOY5OMAfCd50f9Hz9OdxixlM0fe-xOXA5PiasXbGwNIT5bwmRCPQYFE2NG1swjDCNOZrC1TsjKNM-3jRReKEu2UswRjs4hzC1x5mIHMedBNoQiOi9hBlSl-iOxrzC6XUXSf2GGtCbjfwxhyVhhx_dYfkf3tvwJrWEFqgyW8889iUaNqGfmE3FLjcPcsSV2vDbQMf4AWZ6H9DnT-etGLlgP48iVppmpVFVV4qFHRCj9mZqOwSZJYVRYG6XLXPxTBxB9_0iV3FM-0b__28I4KngCwmYdzOLsk5BJszhIm3a4676xnlwf-s26ooKWSpuBccc0y07w-B-29dKfawwlIIBak0aYpln2KJCNCLCMjbUeGE75bwfndj3iLDUFF1DiStc370wG5sHIvSzW7pLmj2pyHZqPUSMr-sv9G5yFVbkSfGG3PmJaF7Xc8IMvPymoSJNe5BUURjgVT6yrI299VCUCIkEz3sGrtOaZSikRYHEIiIG79FUZWm_iQEevKbiI3-VT6IXAMW_ZBpxoxHqBpSvfGj_KOYS0uOysKz9PpsxOQrVJ2khpZYLu6TnlzMTlZTbB11qVWF4aMZM5tRIfUz-kA_NcINBE528uMrletmF1o_DM6SIOT20kIlpZFEWZa5XTKPlMaTs4yLHSLshdMGS-e2tZAwdTWNNSijDVgWmyvla6A8njHJm1UtnMp7x-hgqwCUHsCiFQyL4bHPXWdBIBGaw6qRfTd2gwN5ybq8zvqj6Lj0SMbt92vfd7FmjoM7z9FyjQNl0USHIsM7EHYyusKQKkURXiZzLg'          httpOnly: false,
  //         secure: true,
  //         domain: '.more.com',
  //         path: '/',
  //         version: '1',
  //       },
  //       true,
  //     );
  //     webViewRef.current?.reload();
  //   }
  // }, [webViewRef, tokens]);

  const ticketsUrl = useMemo(() => {
    return `https://www.more.com/${selectedCountry.toLowerCase()}-${selectedCode}/tickets/`;
  }, [selectedCode, selectedCountry]);

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {
    console.log('onOpenExternalLink', loadRequest.url);

    // Handle phone calls and emails
    if (loadRequest.url.startsWith('tel:') || loadRequest.url.startsWith('mailto:')) {
      Linking.openURL(loadRequest.url);
      return false;
    }

    if (loadRequest.url === ticketsUrl) {
      navigation.goBack();
      return false;
    }

    if (loadRequest.url.includes('login.more.com')) {
      // In case the user want to login, prevent login via browser
      login();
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

  const onHeaderBackButtonPress = () => {
    if (currentUrl.includes('order-history') || currentUrl.includes('order-details')) {
      navigation.navigate('Orders');
    } else if (canGoBack && webViewRef.current) {
      webViewRef.current.goBack();
    } else {
      // If webview can't go back, navigate back in the app
      navigation.goBack();
    }
  };

  const onFileDownload = (event: FileDownloadEvent) => {
    const { downloadUrl } = event.nativeEvent;
    Linking.openURL(downloadUrl);
  };

  return (
    <View style={[styles.container, { paddingTop: top, paddingBottom: bottom }]}>
      <OrderDetailsHeader onPress={onHeaderBackButtonPress} />
      <WebView
        ref={webViewRef}
        source={{
          uri: currentUrl,
        }}
        scalesPageToFit
        allowsBackForwardNavigationGestures
        allowFileAccess
        javaScriptEnabled
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        onFileDownload={onFileDownload}
        onShouldStartLoadWithRequest={onOpenExternalLink}
        onNavigationStateChange={(e) => {
          if (e.url.includes('terms')) {
            setCurrentUrl(selectedOrderUrl);
            navigation.navigate('ProfileStack', {
              screen: 'Terms',
              params: { goBackDestination: 'OrderDetails' },
            });
            return;
          }
          if (e.url.includes('GetAppleWalletPass')) {
            return;
          }
          if (e.url.includes('pdf')) {
            return;
          }
          setCurrentUrl(e.url);
          setCanGoBack(e.canGoBack);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
});

export default OrderDetailsScreen;
