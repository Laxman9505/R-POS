export const WORKING_LOCATION_KEY = "workingLocationId";

export function readWorkingLocation() {
  try {
    return localStorage.getItem(WORKING_LOCATION_KEY) || "";
  } catch {
    return "";
  }
}

export function saveWorkingLocation(locationId: string) {
  try {
    localStorage.setItem(WORKING_LOCATION_KEY, locationId);
  } catch {
    return;
  }
}
