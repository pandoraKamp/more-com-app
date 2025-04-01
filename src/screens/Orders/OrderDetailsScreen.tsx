import { useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';

import OrderDetailsHeader from './OrderDetailsHeader';

const OrderDetailsScreen = ({ route, navigation }) => {
  const { redirectUrl } = route.params;
  const webViewRef = useRef<WebView>(null);
  const [currentUrl, setCurrentUrl] = useState<string>(redirectUrl);

  const onHeaderBackButtonPress = () => {
    if (currentUrl === redirectUrl || currentUrl.includes('order-history') || currentUrl.includes('order-details'))
      navigation.goBack();
    if (webViewRef.current) {
      webViewRef.current.goBack();
      return true;
    }
    return false;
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
    CookieManager.set(
      'http://www.more.com',
      {
        name: '.Auth.Cookie',
        value:
          '9JIa_Sn-i-HPAKHdIWxXuytZVdVi4plUjUILSEvHDaSgTEu4kd6gtOIK4dHphOKT03ZFOF0mxBxqvAYlRquPwKXT9K6uxOhO3cLiv0XJg2R88SFspBPap21OG4SDo-u33xikjYtT2yedj34GDGdy1PQyfI8Fna1Cedt8bs43ThfzlXIMTBiiW9UUKMDNJFskZ-gzq5Jp0M6vO7I2xNx2D9qFaVUivF6iAJK7mfLjElkNDnVFwTmj-q3khjDSvKTCq0vlqlsM_HU2IMQ93jijqETOp7pcQEZpeIJhrmH_ABaowY58NICu3MpuUw_PZLrpFBQ20cRI8_AYGnPp6U3vcBTLMfja1FqUOgC_Z14AfQF3LE_PrM5rI3RzR-7R3URimNdtepCt3kcBANiXUlg1S8lMZUpvhwy8lJF1MVyuZIavQ8vI5Xd9cPT8rzqDPfAQaVSccuE_jC_A5tcTeSbpCM6AJa77J0gblVrUNomF0BP8Ns2BEVC5VjS5xigZ3wIP4WF7KzqRdtm9mw-QcKRHCr-yrDCxDg_9iFqT5Q7pxzJIDjpW2Zwct0GT7B23MwrZkUOWCRKOKYGT0S-03PmahAioeLfMAGF9NIDwkbJ5TOyeR4GMLMjxFID6I598a8G9w0XOIzcW_qJv62ej3waL5aQrWAYf3aGIVV_nOE4Mzy4z8tgXGm-dvcB34JqN2KYrfJGlfUbcl4TX64QbwG94n7ZhiTwBVMCXMmB8qSJNcOtDNui_6CdkxBVVWna3VjlF88tqc2hDsJ4APkg7Z5nUk8M6UZ_XwgTkkF-UwxeXUU8IZuPmqLiqITAsXwU6c-UQbQ84o8IFocHOYrrSGS09-yOO90WFU61xCxfJ5Ndlj0kN8CWejW2w1IOHroD5rpauODfLn2pttD5835YDBB06gydlqrWAQPj15rcWaed6ZxYlkiKitZWjoRmbKf133TODXhtX9asaqgZBDdvwAO8T22w34jI35YOQpQp84yI70v_CsRODrmKC36cAsmIFuJSjfNuvaG1Pdtp3tf3sLL5-eiod1uLMZhtRgb9KA7jlPD923ccjrehzQtjS8IJDnPAifhIUvM6A39FHKh5F69ud5R8uRSqQ-J_crRLNcaVPSTx47k8YcJowbxW6gy8ZUOWcCGczHTtsu9OwKAt3iFiYZDNuLVFuRpHS6e0CbRnIWHlA96ce5fRhDwDRDlOTYe4HCA5UfJTe_RBP8GaZjxda7AWdlZ-ih0zCnxjCw1YC_aysDmrlQV5Hw7XMxeIDo-fVqiGsY-UlW8cUtAS7ZkmKZ1dbnY_QLTnsm7v6MpocyZ3OmEKHlXlIKSSTXINrIG9u9iLDcyIwKgnXBfWQ-5Mw5lKhv2XpZKKccGXbzEt_kbRXdWmAGHC08tgtDzYamPJu7njH5Pzfha8wkZwmA86WBgYoeEvivjyxBYXsU1vEFdN18DDiGIK2Ac6uwBrKxWjaFk9qbSE93p6u8P8bDChXsvbZcpPX1T_JPIQ8ovHo_g4mPJs-5ILwkKXmHlv4XO54pl3R4qhxXRjrTqAAauLrwwX0y-rhNy32xCgsO63UDgIBnwYHZtlBXI07JthTmx9Xf6ds9bRAGiMr19t9rKHua2iKZ2lo0xOCZwVubu4ahJ_gcxWZ_GfpEhgpGWUmS9KR_L9P1n7zgKnF9nJSQhBr15hhwA8cjyJrwzH6Nm8q3bNGHTzLSDxlpeWv5E-_nTW1kaU2u1fHHU7yvRxOspzNFLnAxBgPnDrIx1KRSxZ6yxUnREjek_xsoVDWbbTpVGjDypbGmZuDNmC9QI7DDpKAZpPQ_Vw6FcoWZRboeEXPjZlmTU1bpzAVtl2fxocrGkd6mAA4duQqdrcH1t72VrT3UfGtwaNgFdxCwpv41I-rYSeN_KiBn7-o9Q0kvriswOUacYGBXZaPWZhkT5vXCSo335xeyfxgGfAjlR1aZ-1oDTggUbeo0lBNcYuK_ubljAHz0T5MvQL5-x2cUbEeMh1BUGDRD82a-bDYoxADNpeJDL7wN4YaEnrBBWxJ5hk3qbFjjonPbEPW4CoJY6g3dLKHi2GJfT3CDkriI4yeY_ypOEmT86pf1xC62n6yYKtHblvYVd9ufKcyVoq1WaW68_S51pAro1nTR1OBKIuwpBOl2tIeqtjOlg-WNPFVBWD8VLrXkifyW1CmUUfKr1DHdvTuSoQw0TUWoqCidXqJI83Foro2FTPrMMZjTMXu5OacshW2scLaqlzxsqKwgObnUF_xcUyGg7qoUCvmvI6fsNZu0CyVqr62GHscVJTZeZ9NPFO6Lq_X27pEnH005JcxlQLYIO48KJDMn_PB_FrYZRSwp1fjys7N4xMnjQrIqQlumPGvvj1Z9wZFaCqPdvIzeDXTM8qDE3s3m0qv3a_Ksa_5Hp0YV31iThNObVQP26-III7SfRggK4Z14sdYtISsKSRSuIz1yy4Jfi1vFi-LOoCLfo1XHAOa8Ts7bb6FWSvYES9kqmOFG9nyF-2EjeoV0N2_nVnpyDC_HYNer5tO6HTv5_XsYJKrP9LZ6vhV0t11cSl8i3H-MfH_sywP233gmr19f4QyICQzEDIv1vQzz4lagvZKvFPMF522CDJfyJlJgVb2d_cK9ZMxtoQms0XfmQPwFR_8lQKA-BQLXL_Ha4xXLuYAXuXu9deqIzkBBRlKMKY-3TCtRWGWozvhYQFr-UCHvq5Zin4XwkMa_BYZAuEMw9wJaMIaSbc-0rRaspmvDvX4qCRTH4Yep7CFJQqGBOI3K2TI6Ovrkq50sNgyGY-wHGLVZ0OcPuumzQ8asHqSTDL0I5IgVK8xYvDassR0c9DNDi2V75AlMEdWVAsmjXhMf3ESg_kQfOLQDzrVXQx5ifw0ptsBFQtbf2TYnr7RMiIzdTcvkVibwIZ_BUsS4IqL37bFHgup6IsVVVHb5pbdYxLUqenDZbgqtgl-xAN4qmJfR59KoEvThCrG5kgI-rBLA3NCV8Y-qXgf-ujI_2zgl5HaeBgUH2XtZNa8BtiGu-o8F4XUccfKPvaDUgdgR0ak9_vnKIUqc4rcdXXYNJLwDRpD9ql4rnEYq0Z5NxisELr7Kj46X5dvetdBYOJ6RG4bbpXNvSjBGucL-vwZJ7kUpQlu-uKSO8gZmCm7O41s4XXXjIWt-0Ltw5SzViPBBMa5qI3Fhy048JETrOFjnXyEPSQFxhvgw9K4b2Z-mtxUeyxuOnj0JdELXiFxbMQvLOcabT5Z0H3JmKoPjbhgYDX31mj-MtKhzuvnDDuOE4LpmDZnJ1CN5Y5GAlIFBSaAk7xkt8Cix652YH1h6Sv0qYwO_I1j1isy-B3kDSVeQ8tZha3ihBTx4rxu7_4UBrz3WXiG5fJaEPk_',
        // value: 'UfS8av8HsmLNGkc0YiuXuosZnx6jZmN4eTVurCYg2wF6bs5Ue6LFs7GVTn6_V6LOQCWQFDvv3rWYPYpBnQ3lvn1UzNNP1BqGcc-QnW6sZuwkunTngQo6NlY1JlUUJFcnAs8XtkU35UkwQ2E0jg0FGG0ccpiqqFGhMEDyRu6H31kmdL1CHtM77a5X46Uy16O0DseFO-_KvLxqkTdgmKDvDT6ss07tGDpoQTa1FIaz1SCH8Yq0_1LwN8pARuZV2cjHEABHWRL92gSA0Rn5ksqTFrPlAsr5Rl4n-UM7O_0FcKrrN7yD6DFYurvdvRio_wXEoni9edTALxAMQNbhnskTCB4XFDNAhmltcSlaTfIdnTjvKL-iW8JYwyhXtDPYExyGCG9iuz9FyHf5rSnvIIu7-iJELtOEIL0DjDZNwmlhtOVYlTh8l1A5I45B2HK7b75mdJudvqfKHO1j1ELgOd6LHvGYIBD1SWVnR5gSfW_KprNrUOBkMamkAHf3JK2FNbeZCRPQhOBO58XWHkJieip5t4QZz4bn_GINhkECppExYSsMW4PsyNYUm4gwNSK6QPXxWXNvis5iyuSaGG7_32v2hEdl6AoQUi1gl-vECL_nCx0AVHgZf2sx_7hwiXkymAZ08vfKufiSo12vR7J-K6TyX9nkEMdU8CPyHu53v0TXNmL4wstCFGk7sDAKKuQ_Hy4lYTKXRg1sMkWicfpHRQG4sIDDvtUH3PlmND9fndn4C_BGvbbLAJ7u8PxuUM7Va2TGZmSyt59miutXDyUaFS9WbM70xYGcYdmx1v6JBsgzde3gZ4KDEFEC2QVLowpW47kQSq-A5WL7akA6nJMWzXRwnieldvdWU1h56YK-Iu0damZBs4g8ip6erJbgEU2zU6MQwIZ_GWgQst9TZedDMQ-cZzQNPZ33BkBg2SUuri2wBxDJSgTvkvmZQrLst9oOLEofJt9k0FB3iy21jGKnTSaYTt6mtWVg0x40MpRBRl9TVbutu4XIYpzPIObif6R5e908EwJcHalzy9a2czfTq9ljaZObG0XuNtnCKUBcv35b2EjLfLGz_P5yJnTGprPQSM6QO_T3s3il7-S67_TgH-4czZpXrxwOROYbmSbU8WTHP8x0cU5oY5s7b6L4ZNtnAjjkmox91exZM-1UkvUSpw-12DxnobCMm5mf_M1XyOMHc8sRHAgsGGRdhJMD8fGyQ_QD0aidu_m0fsmO1fAyK7cXY_QwQzKXNzqQEIwvmOn5pPPkB1EkEvwFRPbNIEdvddzQNUItDdRrnV9mHNHnDFcccg1iaHj9hmAV8T52dQA0gLg8fzNNFEDpNqnmoGlFjF-_bXxdcCi6WP5W-rW6II77-10kTifkKLEm55qAUpNKI_cU9qIqx2Lw9lAzpx_iXv9nC62rVU9N_P3wBX4vUXVHYsS4oqCmy57wKYuVZE8y_tyXeHqgfiez4cqfX2DsG7lW005EExgVtooc21K6k5C6P40VVD5vrxNwqQlExnbmm6d7GQ-tlwF-noU0Yk-zG_UfQXKhfop9FgfiDfCbvaLkvYoeHk6ITOb7e7EBuIzNAsFqSbXAKemjfICBcoTmpNWOCpRP3pCb-p2V5fqbGwmXSjvECvB3FNKCuwSrhV7qc46LyBLe0VDoVRE6LM7ruwUv7FZFRXihrKV6idUDhhdhWXTWf1n16nTLM0FhvpfDWd1Y1N3KZ3MpRXCp_ZFLdVyNTrORbgRtuJYxHYNGTdgsypKmSxgKJ4OFwCtuS3_QBOJPtoPSqUx891qYwSw736YvX-TDIT0EWQ8FhObWnn7mGRkDFMJl3Cg_HFou8uOHWnz32FelWlWvJzNsPmQmaQwzcphAFkM3oUBapxgempeGnMEAmeE_rCqggUvPcyOM9DFrlBdAHy4fpTwVBmLilByxuZK7uq-v4qVKxqw5uLN-bjBcwv_1zJGwjPYDvT5OIusBnRGVM8HYYF6tPCE9q0JYN7K6n8TEgwovN3F2ggCUOwU8nncFeJ8OSXlJxgrbnbmF3wzhrmj58L8J_4UGoPlMg6-wK0LuE6FBAoby3FkSFZq34IS-YnjhnBMYF-RGQs0ssWjWL9JBhd3g-BvLJdiJSWstOzVC4XnrcVzPMstqEk3Mbg9n33jJ1cEC1q_TLVwqIhHOvEworh-bG7b3w1C9mmVPf3Chsig2niyhIbk9pIk84A1KxykBeH0WMndAQCK3hVrd8EiivAYcO9nruSYLan2-QjZDcAfo2E25Vy91pMwt1F1CBUKmVOl6zcY6X_eOv7gUtSErGHxzTY6GmJFGdbGOo5pqVNkIyqlwRRbOWDCrNX8av3XETyV0xK70FmQzMy7OzqPlhYKE5L1XNIbJVUriUyKijwSLvXyYeDuG5AMC0OBHajPHB0awUD6_pJOfXhCXL0rXSWmX8c6stNBjYJ1xgIBiZEezMzjP6Oias9HBHTZ0JN-16q7GhX8louXhtPdcU6wXzNbR2foTXvC-t1daSWJXwfV8YrWAcvqPTxAK559Ne5LLfpS9zpn7ijC2cFMQxi-ibUEQifrNYB9gPGFutD2uoV3m1lCJV7eVj0Z4YWXuA2wsbe09LGdI2JQKa6sIegTErPVGJ6qTcFkWW8blQ3KSj8kw45LBKgKKTzqZhYSNrEydLnowFkEQoqLHA4tPTkkCke--vDQz3PYOMtAdaRFtf8XD6WwSc-p0MaSnb6HmWAE7DizpLqGXHX-pVl-1kkLVg4Px9iodbjey-H9sj7grcGmp9Hik8QpxTxSM9P6j6juPqCBy20geMONGVskf_YegeoPy9XSoIa1clR88slMEcWEGJtZdTMfTEIFWGBtFqxVMrCH05oIhe56RajkITnRVzeHxO5DYXVSQtwgtT0mv-Dp1Y7ko1pSvzkqdF0IJobfacTIxkpsAeNef0d-NYe-CbmeuWEl96AMrapRI2YdDs4T6_1DIgp3H4wkK4EnKnxSHN2DBlMOIedHjsHi6jSvfoYdUifqZFcUIfzF0fHaECo5yORXq3YQ-Ti0p_4lps8HlHafrULcnSrU6xH-SfWvBRjwQdYAEEZgIvWqNhiev2KQrbxb8rkuMA-_NUM0rar4V8w6VS8s-z1hYk3XQZMXmJUbPVlkV8VdveqOR-Mf-xmz4zOiS4Bn0-LwY99o8iIXU__yqIQTfk5rTKeANuMkDzKmXBn1BbjK1k8MMPs3qFW_iA7xlUBcJRuFayNdZKZbkTTDm7VZrojoA5L8tThplK8WWzRcm1ZrHvqO48dtqPGyOr7LlB1A0VTNM7VuDXnd3Tgj5iYszHaq4gLcTXTWS3cBZfUXRB_J1QgehWw',
        httpOnly: false,
        secure: true,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );
  }, []);

  return (
    <SafeAreaView style={{ flex: 1 }}>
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
        onNavigationStateChange={(e) => setCurrentUrl(e.url)}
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

export default OrderDetailsScreen;
