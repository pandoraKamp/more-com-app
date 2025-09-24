// Reactotron utility functions for debugging
export const logToReactotron = (message: string, data?: any) => {
  if (__DEV__ && console.tron) {
    if (data) {
      console.tron.display({
        name: message,
        value: data,
        preview: JSON.stringify(data, null, 2).substring(0, 100) + '...',
      });
    } else {
      console.tron.log(message);
    }
  }
};

export const trackApiCall = (endpoint: string, method: string, data?: any, response?: any) => {
  if (__DEV__ && console.tron) {
    console.tron.display({
      name: `API Call: ${method} ${endpoint}`,
      value: {
        request: data,
        response: response,
        timestamp: new Date().toISOString(),
      },
      preview: `${method} ${endpoint} - ${response ? 'Success' : 'Pending'}`,
    });
  }
};

export const trackAuthAction = (action: string, success: boolean, data?: any) => {
  if (__DEV__ && console.tron) {
    console.tron.display({
      name: `Auth: ${action}`,
      value: {
        action,
        success,
        data,
        timestamp: new Date().toISOString(),
      },
      preview: `${action} - ${success ? '✅' : '❌'}`,
    });
  }
};

export const trackUserAction = (action: string, data?: any) => {
  if (__DEV__ && console.tron) {
    console.tron.display({
      name: `User Action: ${action}`,
      value: {
        action,
        data,
        timestamp: new Date().toISOString(),
      },
      preview: action,
    });
  }
};