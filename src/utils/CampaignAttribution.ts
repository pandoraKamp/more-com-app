import analytics from '@react-native-firebase/analytics';
import { Linking } from 'react-native';
import { MMKV } from 'react-native-mmkv';

// Storage for campaign data
const campaignStorage = new MMKV({
  id: 'campaign-attribution-storage',
});

/**
 * Campaign Attribution Manager
 * Tracks UTM parameters and campaign data from deep links
 */

interface CampaignParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  campaign_id?: string;
  ad_id?: string;
  adgroup_id?: string;
  creative_id?: string;
}

/**
 * Extract UTM parameters from a URL
 * React Native compatible - doesn't use URLSearchParams
 */
const extractUTMParams = (url: string): CampaignParams => {
  try {
    if (__DEV__) {
      console.log('📊 [Campaign Attribution] Parsing URL:', url);
    }

    // Split URL to get query string
    const queryString = url.split('?')[1];
    if (!queryString) {
      if (__DEV__) {
        console.log('📊 [Campaign Attribution] No query string found');
      }
      return {};
    }

    if (__DEV__) {
      console.log('📊 [Campaign Attribution] Query string:', queryString);
    }

    const params: CampaignParams = {};

    // Parse query string manually
    const pairs = queryString.split('&');
    const paramsMap: { [key: string]: string } = {};

    if (__DEV__) {
      console.log('📊 [Campaign Attribution] Query pairs:', pairs);
    }

    pairs.forEach((pair) => {
      const [key, value] = pair.split('=');
      if (key && value) {
        // Decode URI component to handle special characters
        const decodedKey = decodeURIComponent(key);
        const decodedValue = decodeURIComponent(value);
        paramsMap[decodedKey] = decodedValue;

        if (__DEV__) {
          console.log(`📊 [Campaign Attribution] Parsed param: ${decodedKey} = ${decodedValue}`);
        }
      }
    });

    if (__DEV__) {
      console.log('📊 [Campaign Attribution] All parsed params:', JSON.stringify(paramsMap, null, 2));
    }

    // Extract standard UTM parameters
    if (paramsMap.utm_source) params.utm_source = paramsMap.utm_source;
    if (paramsMap.utm_medium) params.utm_medium = paramsMap.utm_medium;
    if (paramsMap.utm_campaign) params.utm_campaign = paramsMap.utm_campaign;
    if (paramsMap.utm_term) params.utm_term = paramsMap.utm_term;
    if (paramsMap.utm_content) params.utm_content = paramsMap.utm_content;

    // Extract Google Ads specific parameters
    if (paramsMap.campaign_id) params.campaign_id = paramsMap.campaign_id;
    if (paramsMap.ad_id) params.ad_id = paramsMap.ad_id;
    if (paramsMap.adgroup_id) params.adgroup_id = paramsMap.adgroup_id;
    if (paramsMap.creative_id) params.creative_id = paramsMap.creative_id;

    if (__DEV__) {
      console.log('📊 [Campaign Attribution] Final extracted params:', JSON.stringify(params, null, 2));
    }

    return params;
  } catch (error) {
    console.error('Error extracting UTM params:', error);
    return {};
  }
};

/**
 * Save campaign parameters to storage
 */
const saveCampaignParams = (params: CampaignParams) => {
  try {
    const timestamp = Date.now();
    campaignStorage.set('campaign_params', JSON.stringify(params));
    campaignStorage.set('campaign_timestamp', timestamp);

    if (__DEV__) {
      console.log('📊 [Campaign Attribution] Saved campaign params:');
      console.log(JSON.stringify(params, null, 2));
    }
  } catch (error) {
    console.error('Error saving campaign params:', error);
  }
};

/**
 * Get saved campaign parameters
 */
export const getSavedCampaignParams = (): CampaignParams | null => {
  try {
    const paramsStr = campaignStorage.getString('campaign_params');
    if (paramsStr) {
      return JSON.parse(paramsStr);
    }
    return null;
  } catch (error) {
    console.error('Error getting campaign params:', error);
    return null;
  }
};

/**
 * Log campaign attribution to Firebase Analytics
 */
export const logCampaignAttribution = async (params: CampaignParams) => {
  try {
    // Prepare parameters - ensure all values are strings and names follow Firebase rules
    const eventParams: { [key: string]: string } = {};

    if (params.utm_source) eventParams.source = params.utm_source;
    if (params.utm_medium) eventParams.medium = params.utm_medium;
    if (params.utm_campaign) eventParams.campaign = params.utm_campaign;
    if (params.utm_term) eventParams.term = params.utm_term;
    if (params.utm_content) eventParams.content = params.utm_content;
    if (params.campaign_id) eventParams.campaign_id = params.campaign_id;
    if (params.ad_id) eventParams.ad_id = params.ad_id;
    if (params.adgroup_id) eventParams.adgroup_id = params.adgroup_id;
    if (params.creative_id) eventParams.creative_id = params.creative_id;

    // Log campaign details event with properly formatted params
    await analytics().logEvent('campaign_details', eventParams);

    if (__DEV__) {
      console.log('📊 [Campaign Attribution] Event logged to Firebase:');
      console.log('Event name: campaign_details');
      console.log('Parameters:', JSON.stringify(eventParams, null, 2));
    }

    // Set user properties for campaign attribution
    if (params.utm_source) {
      await analytics().setUserProperty('first_utm_source', params.utm_source);
    }
    if (params.utm_campaign) {
      await analytics().setUserProperty('first_utm_campaign', params.utm_campaign);
    }
    if (params.campaign_id) {
      await analytics().setUserProperty('first_campaign_id', params.campaign_id);
    }

    if (__DEV__) {
      console.log('📊 [Campaign Attribution] User properties set');
    }
  } catch (error) {
    console.error('Error logging campaign attribution:', error);
  }
};

/**
 * Handle deep link and extract campaign data
 */
export const handleDeepLink = async (url: string) => {
  try {
    console.log('🔴 [DEBUG] ========================================');
    console.log('🔴 [DEBUG] RAW URL RECEIVED:', url);
    console.log('🔴 [DEBUG] URL LENGTH:', url.length);
    console.log('🔴 [DEBUG] URL TYPE:', typeof url);
    console.log('🔴 [DEBUG] ========================================');

    const params = extractUTMParams(url);

    console.log('🔴 [DEBUG] PARAMS EXTRACTED:', Object.keys(params).length, 'params');
    console.log('🔴 [DEBUG] PARAMS OBJECT:', params);

    // Only process if we have campaign data
    if (Object.keys(params).length > 0) {
      saveCampaignParams(params);
      await logCampaignAttribution(params);
    }

    return params;
  } catch (error) {
    console.error('Error handling deep link:', error);
    return {};
  }
};

/**
 * Initialize campaign tracking - call this on app startup
 */
export const initializeCampaignTracking = async () => {
  try {
    // Check if this is first open
    const isFirstOpen = !campaignStorage.getBoolean('has_opened_before');

    if (isFirstOpen) {
      campaignStorage.set('has_opened_before', true);

      // Get initial URL (for app installs from ads)
      const initialUrl = await Linking.getInitialURL();

      if (initialUrl) {
        if (__DEV__) {
          console.log('📊 [Campaign Attribution] Initial URL detected:', initialUrl);
        }
        await handleDeepLink(initialUrl);
      }
    }

    // Listen for deep links when app is already open
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (__DEV__) {
        console.log('📊 [Campaign Attribution] Deep link received:', url);
      }
      handleDeepLink(url);
    });

    return subscription;
  } catch (error) {
    console.error('Error initializing campaign tracking:', error);
    return null;
  }
};

/**
 * Log events with campaign attribution
 * Use this wrapper to automatically include campaign data with your events
 */
export const logEventWithAttribution = async (
  eventName: string,
  eventParams?: { [key: string]: any }
) => {
  try {
    const campaignParams = getSavedCampaignParams();

    // Format campaign parameters for Firebase Analytics
    const formattedCampaignParams: { [key: string]: string } = {};
    if (campaignParams) {
      if (campaignParams.utm_source) formattedCampaignParams.source = campaignParams.utm_source;
      if (campaignParams.utm_medium) formattedCampaignParams.medium = campaignParams.utm_medium;
      if (campaignParams.utm_campaign) formattedCampaignParams.campaign = campaignParams.utm_campaign;
      if (campaignParams.utm_term) formattedCampaignParams.term = campaignParams.utm_term;
      if (campaignParams.utm_content) formattedCampaignParams.content = campaignParams.utm_content;
      if (campaignParams.campaign_id) formattedCampaignParams.campaign_id = campaignParams.campaign_id;
      if (campaignParams.ad_id) formattedCampaignParams.ad_id = campaignParams.ad_id;
      if (campaignParams.adgroup_id) formattedCampaignParams.adgroup_id = campaignParams.adgroup_id;
      if (campaignParams.creative_id) formattedCampaignParams.creative_id = campaignParams.creative_id;
    }

    const enrichedParams = {
      ...eventParams,
      ...formattedCampaignParams,
    };

    await analytics().logEvent(eventName, enrichedParams);

    if (__DEV__) {
      console.log(`📊 [Campaign Attribution] Event with attribution: ${eventName}`);
      console.log('Parameters:', JSON.stringify(enrichedParams, null, 2));
    }
  } catch (error) {
    console.error('Error logging event with attribution:', error);
  }
};

/**
 * Clear campaign attribution data (useful for testing)
 */
export const clearCampaignData = () => {
  try {
    campaignStorage.clearAll();
    if (__DEV__) {
      console.log('📊 [Campaign Attribution] Campaign data cleared');
    }
  } catch (error) {
    console.error('Error clearing campaign data:', error);
  }
};
