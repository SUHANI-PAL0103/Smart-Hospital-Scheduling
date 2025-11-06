/**
 * Centralized data storage utility for Hospital Scheduler
 * This will handle all data persistence for doctors, patients, beds, tests, and ambulance
 */

class HospitalDataStorage {
  constructor() {
    this.storageKeys = {
      doctors: 'hospital_doctors',
      patients: 'hospital_patients',
      beds: 'hospital_beds',
      wards: 'hospital_wards',
      tests: 'hospital_tests',
      ambulances: 'hospital_ambulances',
      emergencyCalls: 'hospital_emergencyCalls'
    };
    this.migrateOldData();
  }

  // Migrate old data from non-prefixed keys
  migrateOldData() {
    const oldKeys = ['wards', 'ambulances', 'emergencyCalls'];
    oldKeys.forEach(key => {
      const oldData = localStorage.getItem(key);
      if (oldData && !localStorage.getItem(this.storageKeys[key])) {
        // Migrate old data to new key
        localStorage.setItem(this.storageKeys[key], oldData);
        console.log(`Migrated ${key} data to ${this.storageKeys[key]}`);
      }
    });
  }

  // Generic method to get data for any module
  getData(module) {
    try {
      const data = localStorage.getItem(this.storageKeys[module]);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error(`Error loading ${module} data:`, error);
      return [];
    }
  }

  // Generic method to save data for any module
  saveData(module, data) {
    try {
      localStorage.setItem(this.storageKeys[module], JSON.stringify(data));
      return true;
    } catch (error) {
      console.error(`Error saving ${module} data:`, error);
      return false;
    }
  }

  // Get specific item by ID
  getItemById(module, id) {
    const data = this.getData(module);
    return data.find(item => item.id === id);
  }

  // Add new item
  addItem(module, item) {
    const data = this.getData(module);
    const newItem = { ...item, id: Date.now(), createdAt: new Date().toISOString() };
    data.push(newItem);
    this.saveData(module, data);
    return newItem;
  }

  // Update existing item
  updateItem(module, id, updates) {
    const data = this.getData(module);
    const index = data.findIndex(item => item.id === id);
    if (index !== -1) {
      data[index] = { ...data[index], ...updates, updatedAt: new Date().toISOString() };
      this.saveData(module, data);
      return data[index];
    }
    return null;
  }

  // Delete item
  deleteItem(module, id) {
    const data = this.getData(module);
    const filteredData = data.filter(item => item.id !== id);
    this.saveData(module, filteredData);
    return filteredData;
  }

  // Clear all data for a module
  clearModuleData(module) {
    localStorage.removeItem(this.storageKeys[module]);
  }

  // Clear all hospital data
  clearAllData() {
    Object.values(this.storageKeys).forEach(key => {
      localStorage.removeItem(key);
    });
  }

  // Get statistics for dashboard
  getStats() {
    return {
      doctors: this.getData('doctors').length,
      patients: this.getData('patients').length,
      beds: this.getData('beds').length,
      wards: this.getData('wards').length,
      tests: this.getData('tests').length,
      ambulances: this.getData('ambulances').length,
      emergencyCalls: this.getData('emergencyCalls').length
    };
  }
}

// Create singleton instance
const hospitalStorage = new HospitalDataStorage();

export default hospitalStorage;