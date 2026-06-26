// Storage helper for Study Planner App

const PREFIX = 'studyplan_';

export const Storage = {
  get(key, defaultValue = null) {
    try {
      const data = localStorage.getItem(PREFIX + key);
      return data ? JSON.parse(data) : defaultValue;
    } catch (e) {
      console.error(`Error reading ${key} from storage:`, e);
      return defaultValue;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`Error saving ${key} to storage:`, e);
      return false;
    }
  }
};
