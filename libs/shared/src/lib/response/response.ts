export const success = (message: string, payload?: any) => {
  if (payload === undefined) {
    return {
      success: true,
      message,
    };
  } else {
    return {
      success: true,
      message,
      data:payload,
    };
  }
};
