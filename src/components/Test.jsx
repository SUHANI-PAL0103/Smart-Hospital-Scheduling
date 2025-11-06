import React, { useState, useEffect } from "react";
import "./Test-modern.css";
import hospitalStorage from "../utils/dataStorage";
import { FaVials, FaUserMd, FaCalendarAlt, FaClock, FaCheckCircle } from "react-icons/fa";

function Test({ onBack }) {
  const [tests, setTests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [selectedTests, setSelectedTests] = useState([]);
  const [customTest, setCustomTest] = useState("");
  const [showAlert, setShowAlert] = useState({ show: false, message: "", type: "" });
  const [scheduledTests, setScheduledTests] = useState([]);

  // Available test types with duration (in minutes)
  const availableTests = [
    { name: "Blood Test", duration: 15, category: "General" },
    { name: "Ultrasound", duration: 30, category: "Imaging" },
    { name: "X-Ray", duration: 20, category: "Imaging" },
    { name: "CT Scan", duration: 45, category: "Imaging" },
    { name: "MRI", duration: 60, category: "Imaging" },
    { name: "ECG", duration: 15, category: "Cardiology" },
    { name: "Echo", duration: 30, category: "Cardiology" },
    { name: "Urine Test", duration: 10, category: "General" },
    { name: "Diabetes Test", duration: 15, category: "General" },
    { name: "Pregnancy Test", duration: 10, category: "Obstetrics" },
    { name: "Thyroid Test", duration: 15, category: "General" },
    { name: "Liver Function Test", duration: 20, category: "General" },
  ];

  // Load data on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const loadedTests = hospitalStorage.getData("tests");
    const loadedPatients = hospitalStorage.getData("patients");
    const loadedDoctors = hospitalStorage.getData("doctors");
    setTests(loadedTests);
    setPatients(loadedPatients);
    setDoctors(loadedDoctors);
    
    // Schedule tests using SJF algorithm
    scheduleTestsWithSJF(loadedTests);
  };

  const showMessage = (message, type = "success") => {
    setShowAlert({ show: true, message, type });
    setTimeout(() => setShowAlert({ show: false, message: "", type: "" }), 4000);
  };

  // Auto-assign available doctor based on test category
  const autoAssignDoctor = (testCategory) => {
    // Filter only available doctors (not on leave or busy)
    const availableDoctors = doctors.filter(d => d.availability === "available");
    
    if (availableDoctors.length === 0) return null;

    // Try to match doctor specialization with test category
    const specialistDoctor = availableDoctors.find(d => {
      if (testCategory === "Cardiology" && d.specialization.toLowerCase().includes("cardio")) return true;
      if (testCategory === "Imaging" && d.specialization.toLowerCase().includes("radio")) return true;
      if (testCategory === "Obstetrics" && d.specialization.toLowerCase().includes("gynec")) return true;
      return false;
    });

    return specialistDoctor || availableDoctors[0];
  };

  // Shortest Job First (SJF) Scheduling Algorithm
  const scheduleTestsWithSJF = (testsList) => {
    if (!testsList || testsList.length === 0) {
      setScheduledTests([]);
      return;
    }

    const pendingTests = testsList.filter(t => t.status === "pending" || t.status === "scheduled");
    
    // Sort tests by duration (shortest first) for SJF
    const sortedTests = [...pendingTests].sort((a, b) => a.duration - b.duration);

    let currentTime = new Date();
    const scheduled = sortedTests.map((test, index) => {
      const startTime = new Date(currentTime);
      const endTime = new Date(currentTime.getTime() + test.duration * 60000);
      
      // Calculate waiting time (how long this test waits before starting)
      const waitingTime = (startTime - new Date()) / 60000; // in minutes
      
      currentTime = endTime;

      return {
        ...test,
        scheduledStart: startTime,
        scheduledEnd: endTime,
        position: index + 1,
        waitingTime: Math.max(0, waitingTime),
        // Flag if this test was reordered by SJF
        reordered: pendingTests.indexOf(test) !== index
      };
    });

    setScheduledTests(scheduled);
  };

  // Handle test assignment
  const handleAssignTests = () => {
    if (!selectedPatient) {
      showMessage("Please select a patient", "danger");
      return;
    }

    if (selectedTests.length === 0) {
      showMessage("Please select at least one test", "danger");
      return;
    }

    const patient = patients.find(p => p.id === parseInt(selectedPatient));
    if (!patient) {
      showMessage("Patient not found", "danger");
      return;
    }

    // Create test records for each selected test
    const newTests = selectedTests.map(testName => {
      const testInfo = availableTests.find(t => t.name === testName);
      const assignedDoctor = autoAssignDoctor(testInfo?.category || "General");

      return {
        id: Date.now() + Math.random(),
        patientId: patient.id,
        patientName: patient.name,
        testName: testName,
        duration: testInfo?.duration || 20,
        category: testInfo?.category || "General",
        doctorId: assignedDoctor?.id || null,
        doctorName: assignedDoctor?.name || "Not Assigned",
        status: "pending",
        assignedAt: new Date().toISOString(),
        completedAt: null
      };
    });

    const updatedTests = [...tests, ...newTests];
    setTests(updatedTests);
    hospitalStorage.saveData("tests", updatedTests);
    scheduleTestsWithSJF(updatedTests);

    showMessage(`${newTests.length} test(s) assigned to ${patient.name} successfully`, "success");
    
    // Reset form
    setSelectedPatient("");
    setSelectedTests([]);
    setCustomTest("");
  };

  // Toggle test selection
  const toggleTestSelection = (testName) => {
    if (selectedTests.includes(testName)) {
      setSelectedTests(selectedTests.filter(t => t !== testName));
    } else {
      setSelectedTests([...selectedTests, testName]);
    }
  };

  // Add custom test
  const handleAddCustomTest = () => {
    if (!customTest.trim()) return;
    
    const newTestName = customTest.trim();
    if (!selectedTests.includes(newTestName)) {
      setSelectedTests([...selectedTests, newTestName]);
    }
    setCustomTest("");
  };

  // Mark test as completed
  const handleCompleteTest = (testId) => {
    const updatedTests = tests.map(t => 
      t.id === testId 
        ? { ...t, status: "completed", completedAt: new Date().toISOString() }
        : t
    );
    setTests(updatedTests);
    hospitalStorage.saveData("tests", updatedTests);
    scheduleTestsWithSJF(updatedTests);
    showMessage("Test marked as completed", "success");
  };

  // Delete test
  const handleDeleteTest = (testId) => {
    if (window.confirm("Are you sure you want to delete this test?")) {
      const updatedTests = tests.filter(t => t.id !== testId);
      setTests(updatedTests);
      hospitalStorage.saveData("tests", updatedTests);
      scheduleTestsWithSJF(updatedTests);
      showMessage("Test deleted successfully", "success");
    }
  };

  // Get test statistics
  const getTestStats = () => {
    const pendingTests = tests.filter(t => t.status === "pending" || t.status === "scheduled");
    
    // Calculate average waiting time for SJF
    const avgWaitingTimeSJF = scheduledTests.length > 0
      ? scheduledTests.reduce((sum, t) => sum + t.waitingTime, 0) / scheduledTests.length
      : 0;
    
    // Calculate what the average waiting time would be with FCFS (First Come First Serve)
    let fcfsTime = 0;
    let fcfsTotalWait = 0;
    pendingTests.forEach((test, index) => {
      fcfsTotalWait += fcfsTime;
      fcfsTime += test.duration;
    });
    const avgWaitingTimeFCFS = pendingTests.length > 0 ? fcfsTotalWait / pendingTests.length : 0;
    
    // Calculate time saved
    const timeSaved = avgWaitingTimeFCFS - avgWaitingTimeSJF;
    
    return {
      total: tests.length,
      pending: tests.filter(t => t.status === "pending").length,
      scheduled: tests.filter(t => t.status === "scheduled").length,
      completed: tests.filter(t => t.status === "completed").length,
      totalDuration: scheduledTests.reduce((sum, t) => sum + t.duration, 0),
      avgWaitingTimeSJF: Math.round(avgWaitingTimeSJF),
      avgWaitingTimeFCFS: Math.round(avgWaitingTimeFCFS),
      timeSaved: Math.round(timeSaved)
    };
  };

  const stats = getTestStats();

  // Group tests by category
  const groupedTests = availableTests.reduce((acc, test) => {
    if (!acc[test.category]) {
      acc[test.category] = [];
    }
    acc[test.category].push(test);
    return acc;
  }, {});

  return (
    <div className="test-container">
      {/* Back Button */}
      <button className="back-button" onClick={onBack}>
        ← Back to Dashboard
      </button>

      {/* Header */}
      <div className="test-header">
        <div className="header-content">
          <h1 className="test-title">
            <FaVials className="icon" /> Test Management System
          </h1>
          <div className="header-stats">
            <div className="stat-item total">
              <span className="stat-number">{stats.total}</span>
              <span className="stat-label">Total Tests</span>
            </div>
            <div className="stat-item pending">
              <span className="stat-number">{stats.pending}</span>
              <span className="stat-label">Pending</span>
            </div>
            <div className="stat-item scheduled">
              <span className="stat-number">{stats.scheduled}</span>
              <span className="stat-label">Scheduled</span>
            </div>
            <div className="stat-item completed">
              <span className="stat-number">{stats.completed}</span>
              <span className="stat-label">Completed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Message */}
      {showAlert.show && (
        <div className={`alert-message alert-${showAlert.type}`}>
          <span className="alert-icon">
            {showAlert.type === "success" ? "✓" : "⚠"}
          </span>
          {showAlert.message}
        </div>
      )}

      {/* Test Assignment Form */}
      <div className="test-form-card">
        <div className="form-header">
          <FaVials className="form-icon" />
          Assign Tests to Patient
        </div>
        <div className="test-form">
          {/* Patient Selection */}
          <div className="form-group full-width">
            <label>Select Patient *</label>
            <select
              value={selectedPatient}
              onChange={(e) => setSelectedPatient(e.target.value)}
              className="form-control"
            >
              <option value="">-- Select Patient --</option>
              {patients.map(patient => (
                <option key={patient.id} value={patient.id}>
                  {patient.name} - Age: {patient.age} - {patient.disease || "N/A"}
                </option>
              ))}
            </select>
          </div>

          {/* Test Selection by Category */}
          <div className="form-group full-width">
            <label>Select Tests * (Multiple Selection)</label>
            <div className="test-categories">
              {Object.entries(groupedTests).map(([category, categoryTests]) => (
                <div key={category} className="test-category-group">
                  <h4 className="category-title">{category}</h4>
                  <div className="test-options">
                    {categoryTests.map(test => (
                      <div
                        key={test.name}
                        className={`test-option ${selectedTests.includes(test.name) ? 'selected' : ''}`}
                        onClick={() => toggleTestSelection(test.name)}
                      >
                        <div className="test-option-info">
                          <span className="test-name">{test.name}</span>
                          <span className="test-duration">
                            <FaClock /> {test.duration} min
                          </span>
                        </div>
                        {selectedTests.includes(test.name) && (
                          <FaCheckCircle className="check-icon" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Test Input */}
          <div className="form-group full-width">
            <label>Add Custom Test (Optional)</label>
            <div className="custom-test-input">
              <input
                type="text"
                value={customTest}
                onChange={(e) => setCustomTest(e.target.value)}
                placeholder="Enter custom test name"
                className="form-control"
                onKeyPress={(e) => e.key === 'Enter' && handleAddCustomTest()}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAddCustomTest}
                disabled={!customTest.trim()}
              >
                Add
              </button>
            </div>
          </div>

          {/* Selected Tests Preview */}
          {selectedTests.length > 0 && (
            <div className="selected-tests-preview">
              <h4>Selected Tests ({selectedTests.length}):</h4>
              <div className="selected-tests-list">
                {selectedTests.map((test, index) => (
                  <span key={index} className="selected-test-badge">
                    {test}
                    <button
                      className="remove-test-btn"
                      onClick={() => toggleTestSelection(test)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="form-actions">
            <button
              className="btn btn-primary"
              onClick={handleAssignTests}
              disabled={!selectedPatient || selectedTests.length === 0}
            >
              <FaVials /> Assign Tests
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setSelectedPatient("");
                setSelectedTests([]);
                setCustomTest("");
              }}
            >
              Clear Form
            </button>
          </div>
        </div>
      </div>

      {/* SJF Scheduled Tests */}
      {scheduledTests.length > 0 && (
        <div className="scheduled-section">
          <h2 className="section-title">
            <FaCalendarAlt /> Test Schedule (Shortest Job First)
          </h2>
          
          {/* Algorithm Impact Stats */}
          <div className="algorithm-impact">
            <div className="impact-card">
              <div className="impact-label">📊 Total Duration</div>
              <div className="impact-value">{stats.totalDuration} min</div>
            </div>
            <div className="impact-card">
              <div className="impact-label">⏱️ Avg Wait (SJF)</div>
              <div className="impact-value success">{stats.avgWaitingTimeSJF} min</div>
            </div>
            <div className="impact-card">
              <div className="impact-label">⏳ Avg Wait (FCFS)</div>
              <div className="impact-value warning">{stats.avgWaitingTimeFCFS} min</div>
            </div>
            <div className="impact-card highlight">
              <div className="impact-label">✨ Time Saved</div>
              <div className="impact-value primary">
                {stats.timeSaved > 0 ? `${stats.timeSaved} min` : '0 min'}
              </div>
              <div className="impact-subtitle">
                {stats.timeSaved > 0 
                  ? `${Math.round((stats.timeSaved / stats.avgWaitingTimeFCFS) * 100)}% faster`
                  : 'Add more tests to see impact'}
              </div>
            </div>
            <div className="impact-card">
              <div className="impact-label">🏁 Est. Completion</div>
              <div className="impact-value">
                {scheduledTests.length > 0 
                  ? scheduledTests[scheduledTests.length - 1].scheduledEnd.toLocaleTimeString()
                  : "N/A"}
              </div>
            </div>
          </div>
          
          <div className="schedule-info">
            <p className="info-highlight">
              💡 <strong>SJF Algorithm:</strong> Schedules shorter tests first to minimize average waiting time!
            </p>
          </div>
          
          <div className="scheduled-tests-list">
            {scheduledTests.map((test) => (
              <div key={test.id} className={`scheduled-test-card ${test.reordered ? 'reordered' : ''}`}>
                <div className="schedule-position">#{test.position}</div>
                <div className="test-info">
                  <h4>{test.testName}</h4>
                  <p className="patient-name">Patient: {test.patientName}</p>
                  <p className="doctor-name">
                    <FaUserMd /> Doctor: {test.doctorName}
                  </p>
                  {test.reordered && (
                    <div className="reorder-badge">
                      🔄 Prioritized by SJF
                    </div>
                  )}
                </div>
                <div className="schedule-time">
                  <div className="time-slot">
                    <FaClock />
                    <span>{test.scheduledStart.toLocaleTimeString()} - {test.scheduledEnd.toLocaleTimeString()}</span>
                  </div>
                  <div className="duration-badge">{test.duration} min</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Tests List */}
      <div className="tests-section">
        <h2 className="section-title">
          All Tests <span className="test-count">({tests.length})</span>
        </h2>
        
        {tests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🧪</div>
            <h3>No Tests Assigned</h3>
            <p>Start by assigning tests to patients using the form above.</p>
          </div>
        ) : (
          <div className="tests-grid">
            {tests.map((test) => (
              <div key={test.id} className={`test-card status-${test.status}`}>
                <div className="test-card-header">
                  <h3>{test.testName}</h3>
                  <span className={`status-badge ${test.status}`}>
                    {test.status.toUpperCase()}
                  </span>
                </div>
                <div className="test-details">
                  <p><strong>Patient:</strong> {test.patientName}</p>
                  <p><strong>Doctor:</strong> {test.doctorName}</p>
                  <p><strong>Category:</strong> {test.category}</p>
                  <p><strong>Duration:</strong> {test.duration} minutes</p>
                  <p><strong>Assigned:</strong> {new Date(test.assignedAt).toLocaleString()}</p>
                  {test.completedAt && (
                    <p><strong>Completed:</strong> {new Date(test.completedAt).toLocaleString()}</p>
                  )}
                </div>
                <div className="test-actions">
                  {test.status !== "completed" && (
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => handleCompleteTest(test.id)}
                    >
                      <FaCheckCircle /> Mark Complete
                    </button>
                  )}
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => handleDeleteTest(test.id)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Test;
