import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * What Steve remembers between visits, on the phone only: when the phone
 * gets the user (the coach's first question). Home uses it to say the right
 * thing at the right hour. Never sent anywhere.
 */
const WHEN_KEY = "steve.when";

export const rememberWhen = (when: string) => AsyncStorage.setItem(WHEN_KEY, when).catch(() => {});
export const recallWhen = () => AsyncStorage.getItem(WHEN_KEY).catch(() => null);
