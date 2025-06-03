import React, { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';

import { useOrdersStore } from '@store';

import OrderDetailsHeader from './OrderDetailsHeader';
import { Theme } from '@theme';

const OrderDetailsScreen = ({ navigation }) => {
  const webViewRef = useRef<WebView>(null);
  const { selectedOrderUrl } = useOrdersStore();
  const [currentUrl, setCurrentUrl] = useState<string>(selectedOrderUrl);

  const onHeaderBackButtonPress = () => {
    if (currentUrl.includes('order-history') || currentUrl.includes('order-details')) navigation.navigate('Orders');
    else if (webViewRef.current) {
      webViewRef.current.goBack();
    }
  };

  useEffect(() => {
    CookieManager.set(
      'http://www.more.com',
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
    // CookieManager.set(
    //   'http://www.more.com',
    //   {
    //     name: '.Auth.Cookie',
    //     value:
    //       '9JIa_Sn-i-HPAKHdIWxXuytZVdVi4plUjUILSEvHDaSgTEu4kd6gtOIK4dHphOKT03ZFOF0mxBxqvAYlRquPwKXT9K6uxOhO3cLiv0XJg2R88SFspBPap21OG4SDo-u33xikjYtT2yedj34GDGdy1PQyfI8Fna1Cedt8bs43ThfzlXIMTBiiW9UUKMDNJFskZ-gzq5Jp0M6vO7I2xNx2D9qFaVUivF6iAJK7mfLjElkNDnVFwTmj-q3khjDSvKTCq0vlqlsM_HU2IMQ93jijqETOp7pcQEZpeIJhrmH_ABaowY58NICu3MpuUw_PZLrpFBQ20cRI8_AYGnPp6U3vcBTLMfja1FqUOgC_Z14AfQF3LE_PrM5rI3RzR-7R3URimNdtepCt3kcBANiXUlg1S8lMZUpvhwy8lJF1MVyuZIavQ8vI5Xd9cPT8rzqDPfAQaVSccuE_jC_A5tcTeSbpCM6AJa77J0gblVrUNomF0BP8Ns2BEVC5VjS5xigZ3wIP4WF7KzqRdtm9mw-QcKRHCr-yrDCxDg_9iFqT5Q7pxzJIDjpW2Zwct0GT7B23MwrZkUOWCRKOKYGT0S-03PmahAioeLfMAGF9NIDwkbJ5TOyeR4GMLMjxFID6I598a8G9w0XOIzcW_qJv62ej3waL5aQrWAYf3aGIVV_nOE4Mzy4z8tgXGm-dvcB34JqN2KYrfJGlfUbcl4TX64QbwG94n7ZhiTwBVMCXMmB8qSJNcOtDNui_6CdkxBVVWna3VjlF88tqc2hDsJ4APkg7Z5nUk8M6UZ_XwgTkkF-UwxeXUU8IZuPmqLiqITAsXwU6c-UQbQ84o8IFocHOYrrSGS09-yOO90WFU61xCxfJ5Ndlj0kN8CWejW2w1IOHroD5rpauODfLn2pttD5835YDBB06gydlqrWAQPj15rcWaed6ZxYlkiKitZWjoRmbKf133TODXhtX9asaqgZBDdvwAO8T22w34jI35YOQpQp84yI70v_CsRODrmKC36cAsmIFuJSjfNuvaG1Pdtp3tf3sLL5-eiod1uLMZhtRgb9KA7jlPD923ccjrehzQtjS8IJDnPAifhIUvM6A39FHKh5F69ud5R8uRSqQ-J_crRLNcaVPSTx47k8YcJowbxW6gy8ZUOWcCGczHTtsu9OwKAt3iFiYZDNuLVFuRpHS6e0CbRnIWHlA96ce5fRhDwDRDlOTYe4HCA5UfJTe_RBP8GaZjxda7AWdlZ-ih0zCnxjCw1YC_aysDmrlQV5Hw7XMxeIDo-fVqiGsY-UlW8cUtAS7ZkmKZ1dbnY_QLTnsm7v6MpocyZ3OmEKHlXlIKSSTXINrIG9u9iLDcyIwKgnXBfWQ-5Mw5lKhv2XpZKKccGXbzEt_kbRXdWmAGHC08tgtDzYamPJu7njH5Pzfha8wkZwmA86WBgYoeEvivjyxBYXsU1vEFdN18DDiGIK2Ac6uwBrKxWjaFk9qbSE93p6u8P8bDChXsvbZcpPX1T_JPIQ8ovHo_g4mPJs-5ILwkKXmHlv4XO54pl3R4qhxXRjrTqAAauLrwwX0y-rhNy32xCgsO63UDgIBnwYHZtlBXI07JthTmx9Xf6ds9bRAGiMr19t9rKHua2iKZ2lo0xOCZwVubu4ahJ_gcxWZ_GfpEhgpGWUmS9KR_L9P1n7zgKnF9nJSQhBr15hhwA8cjyJrwzH6Nm8q3bNGHTzLSDxlpeWv5E-_nTW1kaU2u1fHHU7yvRxOspzNFLnAxBgPnDrIx1KRSxZ6yxUnREjek_xsoVDWbbTpVGjDypbGmZuDNmC9QI7DDpKAZpPQ_Vw6FcoWZRboeEXPjZlmTU1bpzAVtl2fxocrGkd6mAA4duQqdrcH1t72VrT3UfGtwaNgFdxCwpv41I-rYSeN_KiBn7-o9Q0kvriswOUacYGBXZaPWZhkT5vXCSo335xeyfxgGfAjlR1aZ-1oDTggUbeo0lBNcYuK_ubljAHz0T5MvQL5-x2cUbEeMh1BUGDRD82a-bDYoxADNpeJDL7wN4YaEnrBBWxJ5hk3qbFjjonPbEPW4CoJY6g3dLKHi2GJfT3CDkriI4yeY_ypOEmT86pf1xC62n6yYKtHblvYVd9ufKcyVoq1WaW68_S51pAro1nTR1OBKIuwpBOl2tIeqtjOlg-WNPFVBWD8VLrXkifyW1CmUUfKr1DHdvTuSoQw0TUWoqCidXqJI83Foro2FTPrMMZjTMXu5OacshW2scLaqlzxsqKwgObnUF_xcUyGg7qoUCvmvI6fsNZu0CyVqr62GHscVJTZeZ9NPFO6Lq_X27pEnH005JcxlQLYIO48KJDMn_PB_FrYZRSwp1fjys7N4xMnjQrIqQlumPGvvj1Z9wZFaCqPdvIzeDXTM8qDE3s3m0qv3a_Ksa_5Hp0YV31iThNObVQP26-III7SfRggK4Z14sdYtISsKSRSuIz1yy4Jfi1vFi-LOoCLfo1XHAOa8Ts7bb6FWSvYES9kqmOFG9nyF-2EjeoV0N2_nVnpyDC_HYNer5tO6HTv5_XsYJKrP9LZ6vhV0t11cSl8i3H-MfH_sywP233gmr19f4QyICQzEDIv1vQzz4lagvZKvFPMF522CDJfyJlJgVb2d_cK9ZMxtoQms0XfmQPwFR_8lQKA-BQLXL_Ha4xXLuYAXuXu9deqIzkBBRlKMKY-3TCtRWGWozvhYQFr-UCHvq5Zin4XwkMa_BYZAuEMw9wJaMIaSbc-0rRaspmvDvX4qCRTH4Yep7CFJQqGBOI3K2TI6Ovrkq50sNgyGY-wHGLVZ0OcPuumzQ8asHqSTDL0I5IgVK8xYvDassR0c9DNDi2V75AlMEdWVAsmjXhMf3ESg_kQfOLQDzrVXQx5ifw0ptsBFQtbf2TYnr7RMiIzdTcvkVibwIZ_BUsS4IqL37bFHgup6IsVVVHb5pbdYxLUqenDZbgqtgl-xAN4qmJfR59KoEvThCrG5kgI-rBLA3NCV8Y-qXgf-ujI_2zgl5HaeBgUH2XtZNa8BtiGu-o8F4XUccfKPvaDUgdgR0ak9_vnKIUqc4rcdXXYNJLwDRpD9ql4rnEYq0Z5NxisELr7Kj46X5dvetdBYOJ6RG4bbpXNvSjBGucL-vwZJ7kUpQlu-uKSO8gZmCm7O41s4XXXjIWt-0Ltw5SzViPBBMa5qI3Fhy048JETrOFjnXyEPSQFxhvgw9K4b2Z-mtxUeyxuOnj0JdELXiFxbMQvLOcabT5Z0H3JmKoPjbhgYDX31mj-MtKhzuvnDDuOE4LpmDZnJ1CN5Y5GAlIFBSaAk7xkt8Cix652YH1h6Sv0qYwO_I1j1isy-B3kDSVeQ8tZha3ihBTx4rxu7_4UBrz3WXiG5fJaEPk_',
    //     httpOnly: false,
    //     secure: true,
    //     domain: '.more.com',
    //     path: '/',
    //     version: '1',
    //   },
    //   true,
    // );
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <OrderDetailsHeader onPress={onHeaderBackButtonPress} />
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
        onNavigationStateChange={(e) => {
          if (e.url.includes('terms')) {
            setCurrentUrl(selectedOrderUrl);
            navigation.navigate('ProfileStack', {
              screen: 'Terms',
              params: { goBackDestination: 'OrderDetails' },
            });
            return;
          }
          setCurrentUrl(e.url);
        }}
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
});

export default OrderDetailsScreen;
