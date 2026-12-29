export const Accuracy = { High: 1 };
export async function requestForegroundPermissionsAsync() {
  return { status: navigator.geolocation ? 'granted' : 'denied' };
}
export function getCurrentPositionAsync() {
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
    resolve,
    error => reject(new Error(error.code === 1
      ? 'Байршлын зөвшөөрөл шаардлагатай.'
      : 'Байршил тодорхойлж чадсангүй. Дахин оролдоно уу.')),
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
  ));
}
