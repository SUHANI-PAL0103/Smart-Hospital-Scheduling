# 🏥 Hospital Scheduler - Advanced Healthcare Management System

A comprehensive hospital management system built with React that implements various CPU scheduling algorithms for efficient resource allocation in healthcare operations.

![React](https://img.shields.io/badge/React-19.1.1-blue)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3.7-purple)
![License](https://img.shields.io/badge/License-MIT-green)

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Scheduling Algorithms](#scheduling-algorithms)
- [Installation](#installation)
- [Usage](#usage)
- [Project Structure](#project-structure)
- [Modules](#modules)
- [Technologies Used](#technologies-used)
- [Contributing](#contributing)
- [License](#license)

## 🌟 Overview

Hospital Scheduler is a modern, feature-rich healthcare management system that demonstrates the practical application of CPU scheduling algorithms in real-world scenarios. The system manages doctors, patients, beds, ambulances, and medical tests while optimizing resource allocation using industry-standard scheduling techniques.

## ✨ Features

### 🔐 Core Functionality
- **Doctor Management** - Add, view, and manage hospital staff
- **Patient Management** - Comprehensive patient records with automated bed assignment
- **Bed & Ward Management** - Multi-ward system with real-time occupancy tracking
- **Ambulance Dispatch** - Emergency response with priority scheduling
- **Test Scheduling** - Medical test management with optimal time allocation
- **Data Persistence** - LocalStorage-based data management with automatic cleanup

### 🎯 Smart Features
- **Automated Bed Assignment** - Intelligent bed allocation based on patient severity and age
- **Priority-Based Preemption** - Critical patients can preempt lower priority beds
- **Age-Based Assignment** - Pediatric (≤12 years) and maternity ward support
- **Live Patient Tracking** - Real-time bed occupancy display
- **Emergency Dispatch** - Automated ambulance assignment with queue management
- **Algorithm Comparison** - Visual comparison of scheduling efficiency

## 🧮 Scheduling Algorithms

### 1. **Priority Scheduling with Preemption** (Ambulance Dispatch)
- **Use Case**: Emergency ambulance dispatch
- **Implementation**: Assigns ambulances based on emergency severity
- **Priority Levels**:
  - Critical = 1 (Highest)
  - Serious = 2
  - Moderate = 3
  - Minor = 4 (Lowest)
- **Preemption**: Higher priority emergencies can interrupt lower priority dispatches

### 2. **Multi-Level Bed Assignment Algorithm** (Patient Bed Allocation)

#### **Priority Scheduling** (Critical Patients)
- ICU beds assigned first
- Can preempt Serious and Normal patients if no ICU available
- Guarantees immediate care for life-threatening cases

#### **Round Robin** (Serious Patients)
- Even distribution across General ward beds
- Can preempt Normal patients if General ward full
- Prevents bed monopolization

#### **First Come First Serve (FCFS)** (Normal Patients)
- Sequential bed assignment
- No preemption capability
- Fair allocation for non-emergency cases

#### **Age-Based Assignment**
- **Pediatric Ward**: Patients ≤12 years old
- **Maternity Ward**: Pregnant patients (keyword detection + female gender)

### 3. **Shortest Job First (SJF)** (Medical Test Scheduling)
- **Use Case**: Optimize test scheduling to minimize average waiting time
- **Implementation**: Schedules tests with shortest duration first
- **Benefits**:
  - Reduces average patient waiting time
  - Maximizes test throughput
  - Visual comparison with FCFS shows efficiency gains

## 🚀 Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn package manager

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/hospital-scheduler.git
   cd hospital-scheduler
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open in browser**
   ```
   http://localhost:3000
   ```

## 📖 Usage

### Getting Started

1. **Access Dashboard** - Main dashboard shows all modules
2. **Add Doctors** - Navigate to Doctor Management and add hospital staff
3. **Create Wards & Beds** - Set up ICU, General, Pediatric, and Maternity wards
4. **Register Patients** - Add patients with automatic bed assignment
5. **Manage Ambulances** - Add ambulances and handle emergency calls
6. **Schedule Tests** - Assign tests to patients and view optimized schedules

### Data Management

- **Clear Data**: Use browser console `localStorage.clear()` to reset all data
- **Auto-Cleanup**: System automatically removes invalid references
- **Data Migration**: Automatic migration from old to new storage format

## 📁 Project Structure

```
hospital-scheduler/
│
├── public/
│   ├── favicon.ico
│   ├── index.html
│   ├── manifest.json
│   └── robots.txt
│
├── src/
│   ├── components/
│   │   ├── Ambulance.jsx          # Emergency dispatch module
│   │   ├── Ambulance.css
│   │   ├── Ambulance-modern.css
│   │   ├── Beds.jsx               # Ward & bed management
│   │   ├── Beds.css
│   │   ├── Beds-modern.css
│   │   ├── Doctor.jsx             # Doctor management
│   │   ├── Doctor.css
│   │   ├── Doctor-modern.css
│   │   ├── Patient.jsx            # Patient management with bed assignment
│   │   ├── Patient.css
│   │   ├── Patient-modern.css
│   │   ├── Test.jsx               # Test scheduling with SJF
│   │   ├── Test.css
│   │   └── Test-modern.css
│   │
│   ├── media/
│   │   └── background.mp4         # Background video
│   │
│   ├── utils/
│   │   └── dataStorage.js         # LocalStorage utility
│   │
│   ├── App.js                     # Main application component
│   ├── App.css                    # Global styles
│   ├── index.js                   # Application entry point
│   └── index.css                  # Base styles
│
├── package.json
├── .gitignore
└── README.md
```

## 🏗️ Modules

### 1. Doctor Management
- Add/edit/delete doctors
- Specialization tracking
- Availability status management
- Auto-assignment for tests based on specialization

### 2. Patient Management
- Patient registration with comprehensive details
- **Automated bed assignment** using scheduling algorithms
- Age-based ward assignment (Pediatric/General)
- Maternity ward detection
- Severity-based priority (Critical/Serious/Normal)
- Real-time bed status display

### 3. Bed & Ward Management
- Multi-ward system (ICU, General, Pediatric, Maternity)
- Real-time occupancy tracking
- Patient information tooltips
- Visual bed status indicators
- Automatic cleanup of invalid assignments

### 4. Ambulance Dispatch
- Emergency call management
- **Priority Scheduling** with preemption
- Ambulance availability tracking
- Queue management for waiting calls
- Individual call deletion
- Status tracking (Available, En Route, Under Maintenance, Off Duty)

### 5. Test Scheduling
- **Shortest Job First (SJF)** algorithm
- Multiple test types with varying durations
- Auto-doctor assignment based on specialization
- Visual comparison: SJF vs FCFS
- Test status tracking (Pending/Scheduled/Completed)
- Estimated completion time calculation

## 🛠️ Technologies Used

### Frontend
- **React 19.1.1** - UI library
- **React Bootstrap 2.10.10** - UI components
- **React Icons 5.5.0** - Icon library
- **Bootstrap 5.3.7** - CSS framework

### Development
- **React Scripts 5.0.1** - Build tooling
- **Testing Library** - Component testing
- **Web Vitals** - Performance monitoring

### Storage
- **LocalStorage API** - Client-side data persistence
- Custom storage utility with migration support

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- CPU Scheduling algorithms inspired by operating system concepts
- React community for excellent documentation and support
- Bootstrap team for the comprehensive UI framework

---

**Made with ❤️ for better healthcare management**

