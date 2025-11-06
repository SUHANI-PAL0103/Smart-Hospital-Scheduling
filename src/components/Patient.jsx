import React, { useEffect, useState } from "react";
import hospitalStorage from "../utils/dataStorage";
import "./Patient-modern.css";

function Patient({ onBack }) {
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [beds, setBeds] = useState([]);
  const [newPatient, setNewPatient] = useState({
    name: "",
    age: "",
    severity: "normal", // critical, serious, normal
    phone: "",
    email: "",
    disease: "",
    doctorId: "",
    bedId: "",
    gender: "", // Add gender field
  });
  const [editingPatient, setEditingPatient] = useState(null);
  const [showAlert, setShowAlert] = useState({ show: false, message: "", type: "" });

  // Load patients, doctors, beds
  useEffect(() => {
    const loadedPatients = hospitalStorage.getData("patients") || [];
    const loadedBeds = hospitalStorage.getData("beds") || [];
    const loadedDoctors = hospitalStorage.getData("doctors") || [];
    
    // Clean up patients with invalid bed IDs
    const validPatients = loadedPatients.map(patient => {
      if (patient.bedId) {
        const bedExists = loadedBeds.find(b => b.id.toString() === patient.bedId.toString());
        if (!bedExists) {
          console.warn(`Patient ${patient.name} has invalid bed ID ${patient.bedId}. Clearing bed assignment.`);
          return { ...patient, bedId: "" };
        }
      }
      return patient;
    });
    
    // Save cleaned data if any changes were made
    if (JSON.stringify(validPatients) !== JSON.stringify(loadedPatients)) {
      hospitalStorage.saveData("patients", validPatients);
    }
    
    setPatients(validPatients);
    setDoctors(loadedDoctors);
    setBeds(loadedBeds);
  }, []);

  const showMessage = (message, type = "success") => {
    setShowAlert({ show: true, message, type });
    setTimeout(() => setShowAlert({ show: false, message: "", type: "" }), 4000);
  };

  // OS Scheduling Algorithms for Bed Assignment with Priority and Waiting
  const assignBedBySchedulingAlgorithm = (severity, disease, patientGender, patientAge) => {
    const allBeds = hospitalStorage.getData("beds") || [];
    const allWards = hospitalStorage.getData("wards") || [];
    const allPatients = hospitalStorage.getData("patients") || [];
    
    console.log("All beds in system:", allBeds);
    console.log("All wards in system:", allWards);
    
    // Check if any beds exist at all
    if (allBeds.length === 0) {
      return { bed: null, message: "No beds exist in the system. Please create wards and beds first in the Beds module." };
    }
    
    // Get available beds (not occupied by any patient)
    const availableBeds = allBeds.filter(bed => 
      !allPatients.find(patient => patient.bedId === bed.id.toString())
    );

    console.log("Available beds:", availableBeds);

    let assignedBed = null;

    // Check for Maternity cases (women only)
    const isMaternity = disease && (
      disease.toLowerCase().includes("delivery") || 
      disease.toLowerCase().includes("pregnancy") || 
      disease.toLowerCase().includes("maternity") ||
      disease.toLowerCase().includes("pregnant")
    );

    if (isMaternity) {
      // MATERNITY WARD - Only for women, highest priority for maternity cases
      // Check ward type or bed label
      const maternityBeds = allBeds.filter(bed => {
        const ward = allWards.find(w => w.id === bed.wardId);
        const wardType = ward?.type?.toLowerCase() || '';
        const wardName = ward?.name?.toLowerCase() || '';
        const bedLabel = bed.label?.toLowerCase() || '';
        
        return wardType.includes("maternity") || 
               wardName.includes("maternity") || 
               bedLabel.includes("maternity");
      });
      
      console.log("Maternity beds found:", maternityBeds);
      
      if (maternityBeds.length === 0) {
        return { bed: null, waitingFor: "maternity", message: "No maternity beds exist in the system. Please create a maternity ward first." };
      }
      
      const availableMaternityBeds = maternityBeds.filter(bed =>
        !allPatients.find(patient => patient.bedId === bed.id.toString())
      );

      if (availableMaternityBeds.length > 0) {
        assignedBed = availableMaternityBeds[0]; // FCFS for maternity
      } else {
        // No maternity beds available - return null to wait
        return { bed: null, waitingFor: "maternity", message: "All maternity beds are occupied. Waiting for bed to become available." };
      }
      return { bed: assignedBed, algorithm: "Maternity FCFS", message: "Assigned to Maternity Ward" };
    }

    // PEDIATRIC WARD - For children (age <= 12 years)
    const age = parseInt(patientAge) || 0;
    const isPediatric = age > 0 && age <= 12;

    if (isPediatric) {
      const pediatricBeds = allBeds.filter(bed => {
        const ward = allWards.find(w => w.id === bed.wardId);
        const wardType = ward?.type?.toLowerCase() || '';
        const wardName = ward?.name?.toLowerCase() || '';
        
        return wardType.includes("pediatric") || 
               wardType.includes("paediatric") ||
               wardName.includes("pediatric") || 
               wardName.includes("paediatric") ||
               wardName.includes("children");
      });
      
      console.log("Pediatric beds found:", pediatricBeds);
      
      if (pediatricBeds.length === 0) {
        // No pediatric ward exists, use general logic based on severity
        console.warn("No pediatric ward exists for child patient");
      } else {
        const availablePediatricBeds = pediatricBeds.filter(bed =>
          !allPatients.find(patient => patient.bedId === bed.id.toString())
        );

        if (availablePediatricBeds.length > 0) {
          assignedBed = availablePediatricBeds[0];
          return { bed: assignedBed, algorithm: "Pediatric FCFS", message: "Assigned to Pediatric Ward (Child patient)" };
        } else {
          // All pediatric beds occupied - fall through to severity-based assignment
          console.warn("All pediatric beds occupied, using severity-based assignment");
        }
      }
    }

    // CRITICAL - Priority Scheduling (Highest Priority)
    if (severity === "critical") {
      // First, try to assign ICU bed
      const icuBeds = allBeds.filter(bed => {
        const ward = allWards.find(w => w.id === bed.wardId);
        const wardType = ward?.type?.toLowerCase() || '';
        const wardName = ward?.name?.toLowerCase() || '';
        const bedType = bed.type?.toLowerCase() || '';
        const bedLabel = bed.label?.toLowerCase() || '';
        
        return wardType.includes("icu") || 
               wardName.includes("icu") || 
               bedType.includes("icu") ||
               bedLabel.includes("icu") ||
               wardType.includes("intensive");
      });
      
      console.log("All beds:", allBeds);
      console.log("All wards:", allWards);
      console.log("ICU beds found:", icuBeds);
      
      const availableICUBeds = icuBeds.filter(bed =>
        !allPatients.find(patient => patient.bedId === bed.id.toString())
      );

      console.log("Available ICU beds:", availableICUBeds);

      if (availableICUBeds.length > 0) {
        assignedBed = availableICUBeds[0];
        return { bed: assignedBed, algorithm: "Priority (ICU)", message: "Assigned to ICU - Critical Priority" };
      }

      // No ICU available, try general ward
      const generalBeds = allBeds.filter(bed => {
        const ward = allWards.find(w => w.id === bed.wardId);
        const wardType = ward?.type?.toLowerCase() || '';
        const wardName = ward?.name?.toLowerCase() || '';
        
        return wardType.includes("general") || wardName.includes("general");
      });

      console.log("General beds found:", generalBeds);

      // Try to preempt lower priority patients from general ward (Normal first, then Serious)
      const occupiedGeneralBedsWithNormal = generalBeds.filter(bed => {
        const occupyingPatient = allPatients.find(p => p.bedId === bed.id.toString());
        return occupyingPatient && occupyingPatient.severity === "normal";
      });

      if (occupiedGeneralBedsWithNormal.length > 0) {
        // Preempt the normal patient (Priority Scheduling)
        const bedToPreempt = occupiedGeneralBedsWithNormal[0];
        const patientToDisplace = allPatients.find(p => p.bedId === bedToPreempt.id.toString());
        
        // Remove bed from displaced patient
        hospitalStorage.updateItem("patients", patientToDisplace.id, { 
          ...patientToDisplace, 
          bedId: "",
          displaced: true,
          displacedBy: "Critical Patient - Priority Scheduling"
        });
        
        return { 
          bed: bedToPreempt, 
          algorithm: "Priority Preemption (Normal)", 
          message: `Assigned to General Ward (Preempted normal patient: ${patientToDisplace.name})`,
          displaced: patientToDisplace.name
        };
      }

      // No normal patients to preempt, try preempting serious patients
      const occupiedGeneralBedsWithSerious = generalBeds.filter(bed => {
        const occupyingPatient = allPatients.find(p => p.bedId === bed.id.toString());
        return occupyingPatient && occupyingPatient.severity === "serious";
      });

      if (occupiedGeneralBedsWithSerious.length > 0) {
        // Preempt the serious patient (Critical has higher priority)
        const bedToPreempt = occupiedGeneralBedsWithSerious[0];
        const patientToDisplace = allPatients.find(p => p.bedId === bedToPreempt.id.toString());
        
        // Remove bed from displaced patient
        hospitalStorage.updateItem("patients", patientToDisplace.id, { 
          ...patientToDisplace, 
          bedId: "",
          displaced: true,
          displacedBy: "Critical Patient - Higher Priority"
        });
        
        return { 
          bed: bedToPreempt, 
          algorithm: "Priority Preemption (Serious)", 
          message: `Assigned to General Ward (Preempted serious patient: ${patientToDisplace.name})`,
          displaced: patientToDisplace.name
        };
      }

      // If no general beds with normal patients, try any available bed (fallback)
      const availableGeneralBeds = generalBeds.filter(bed =>
        !allPatients.find(patient => patient.bedId === bed.id.toString())
      );

      if (availableGeneralBeds.length > 0) {
        assignedBed = availableGeneralBeds[0];
        return { bed: assignedBed, algorithm: "Priority (General)", message: "Assigned to General Ward (No ICU available)" };
      }

      // If still no bed, use ANY available bed as emergency fallback
      if (availableBeds.length > 0) {
        assignedBed = availableBeds[0];
        return { bed: assignedBed, algorithm: "Emergency Priority", message: "Assigned to available bed - Emergency case" };
      }

      // No beds at all - wait
      return { bed: null, waitingFor: "icu", message: "Waiting for ICU or General bed - Critical Priority Queue" };
    }

    // SERIOUS - Round Robin with Priority over Normal
    if (severity === "serious") {
      const generalBeds = allBeds.filter(bed => {
        const ward = allWards.find(w => w.id === bed.wardId);
        const wardType = ward?.type?.toLowerCase() || '';
        const wardName = ward?.name?.toLowerCase() || '';
        
        return wardType.includes("general") || wardName.includes("general");
      });

      const availableGeneralBeds = generalBeds.filter(bed =>
        !allPatients.find(patient => patient.bedId === bed.id.toString())
      );

      if (availableGeneralBeds.length > 0) {
        // Round Robin - rotate through available beds
        const seriousPatients = allPatients.filter(p => p.severity === "serious");
        const roundRobinIndex = seriousPatients.length % availableGeneralBeds.length;
        assignedBed = availableGeneralBeds[roundRobinIndex];
        return { bed: assignedBed, algorithm: "Round Robin", message: "Assigned to General Ward - Round Robin" };
      }

      // No available general beds - can preempt normal patient
      const occupiedGeneralBeds = generalBeds.filter(bed => {
        const occupyingPatient = allPatients.find(p => p.bedId === bed.id.toString());
        return occupyingPatient && occupyingPatient.severity === "normal";
      });

      if (occupiedGeneralBeds.length > 0) {
        // Preempt normal patient (Serious has priority over normal)
        const bedToPreempt = occupiedGeneralBeds[0];
        const patientToDisplace = allPatients.find(p => p.bedId === bedToPreempt.id.toString());
        
        hospitalStorage.updateItem("patients", patientToDisplace.id, { 
          ...patientToDisplace, 
          bedId: "",
          displaced: true,
          displacedBy: "Serious Patient - Priority over Normal"
        });
        
        return { 
          bed: bedToPreempt, 
          algorithm: "Round Robin with Preemption", 
          message: `Assigned to General Ward (Preempted normal patient: ${patientToDisplace.name})`,
          displaced: patientToDisplace.name
        };
      }

      // Fallback: use any available bed (EXCEPT ICU - reserve ICU for critical only)
      const nonICUBeds = availableBeds.filter(bed => {
        const ward = allWards.find(w => w.id === bed.wardId);
        const wardType = ward?.type?.toLowerCase() || '';
        const wardName = ward?.name?.toLowerCase() || '';
        const bedLabel = bed.label?.toLowerCase() || '';
        
        // Exclude ICU beds
        return !(wardType.includes("icu") || 
                wardName.includes("icu") || 
                bedLabel.includes("icu") ||
                wardType.includes("intensive"));
      });
      
      if (nonICUBeds.length > 0) {
        assignedBed = nonICUBeds[0];
        return { bed: assignedBed, algorithm: "Round Robin (Any Ward)", message: "Assigned to available bed - No general ward available" };
      }

      // Wait for bed to become available - Do NOT assign to ICU
      return { bed: null, waitingFor: "general", message: "Waiting for General bed (ICU reserved for critical patients only)" };
    }

    // NORMAL - FCFS (First Come First Serve)
    if (severity === "normal") {
      const generalBeds = allBeds.filter(bed => {
        const ward = allWards.find(w => w.id === bed.wardId);
        const wardType = ward?.type?.toLowerCase() || '';
        const wardName = ward?.name?.toLowerCase() || '';
        
        return wardType.includes("general") || wardName.includes("general");
      });

      const availableGeneralBeds = generalBeds.filter(bed =>
        !allPatients.find(patient => patient.bedId === bed.id.toString())
      );

      if (availableGeneralBeds.length > 0) {
        // FCFS - first available bed
        assignedBed = availableGeneralBeds[0];
        return { bed: assignedBed, algorithm: "FCFS", message: "Assigned to General Ward - First Come First Serve" };
      }

      // Fallback: use any available bed (EXCEPT ICU - reserve ICU for critical only)
      const nonICUBeds = availableBeds.filter(bed => {
        const ward = allWards.find(w => w.id === bed.wardId);
        const wardType = ward?.type?.toLowerCase() || '';
        const wardName = ward?.name?.toLowerCase() || '';
        const bedLabel = bed.label?.toLowerCase() || '';
        
        // Exclude ICU beds
        return !(wardType.includes("icu") || 
                wardName.includes("icu") || 
                bedLabel.includes("icu") ||
                wardType.includes("intensive"));
      });
      
      if (nonICUBeds.length > 0) {
        assignedBed = nonICUBeds[0];
        return { bed: assignedBed, algorithm: "FCFS (Any Ward)", message: "Assigned to available bed - No general ward available" };
      }

      // No beds available - wait in queue
      return { bed: null, waitingFor: "general", message: "Waiting for General bed (ICU reserved for critical patients only)" };
    }

    return { bed: null, waitingFor: "any", message: "No beds available" };
  };

  // Auto-assign doctor based on specialization and availability
  const autoAssignDoctor = (disease) => {
    // Filter only available doctors (not on leave or busy)
    const availableDoctors = doctors.filter((d) => {
      const assignedPatients = patients.filter((p) => p.doctorId === d.id.toString()).length;
      return d.availability === "available" && assignedPatients < 5; // Max 5 patients per doctor
    });

    if (availableDoctors.length === 0) return "";

    // Try to match specialization with disease
    const specializedDoctor = availableDoctors.find((d) =>
      d.specialization.toLowerCase().includes(disease.toLowerCase()) ||
      disease.toLowerCase().includes(d.specialization.toLowerCase())
    );

    return specializedDoctor ? specializedDoctor.id.toString() : availableDoctors[0].id.toString();
  };

  // Get only available doctors for dropdown
  const getAvailableDoctors = () => {
    return doctors.filter(d => d.availability === "available");
  };

  // Add new patient
  const handleAddPatient = () => {
    console.log("Add Patient clicked", newPatient);
    
    if (!newPatient.name || !newPatient.age || !newPatient.disease || !newPatient.gender) {
      showMessage("Please fill in all required fields (Name, Age, Gender, Disease)", "danger");
      return;
    }

    // Check if maternity patient is female
    const isMaternity = newPatient.disease && (
      newPatient.disease.toLowerCase().includes("delivery") || 
      newPatient.disease.toLowerCase().includes("pregnancy") || 
      newPatient.disease.toLowerCase().includes("maternity") ||
      newPatient.disease.toLowerCase().includes("pregnant")
    );

    if (isMaternity && newPatient.gender.toLowerCase() !== "female") {
      showMessage("Maternity ward is only for female patients", "danger");
      return;
    }

    console.log("Assigning bed...");
    const bedAssignment = assignBedBySchedulingAlgorithm(newPatient.severity, newPatient.disease, newPatient.gender, newPatient.age);
    console.log("Bed assignment result:", bedAssignment);
    
    if (!bedAssignment || !bedAssignment.bed) {
      const msg = bedAssignment?.message || "No beds available in the system";
      showMessage(`Cannot admit patient: ${msg}`, "danger");
      return;
    }

    // Verify the bed actually exists in the system
    const allBeds = hospitalStorage.getData("beds") || [];
    const bedExists = allBeds.find(b => b.id === bedAssignment.bed.id);
    if (!bedExists) {
      showMessage("Error: Assigned bed does not exist in the system. Please add beds first.", "danger");
      console.error("Bed validation failed. Assigned bed:", bedAssignment.bed, "Available beds:", allBeds);
      return;
    }

    // Auto-assign doctor if not selected
    let doctorId = newPatient.doctorId;
    if (!doctorId) {
      doctorId = autoAssignDoctor(newPatient.disease);
      console.log("Auto-assigned doctor:", doctorId);
    }

    const patientToSave = { 
      ...newPatient, 
      bedId: bedAssignment.bed.id.toString(),
      doctorId: doctorId,
      assignedAt: new Date().toISOString(),
      schedulingAlgorithm: bedAssignment.algorithm,
      assignmentMessage: bedAssignment.message
    };
    
    console.log("Saving patient:", patientToSave);
    const addedPatient = hospitalStorage.addItem("patients", patientToSave);
    
    // UPDATE THE BED WITH PATIENT INFORMATION
    const updatedBed = {
      ...bedAssignment.bed,
      patientId: addedPatient.id.toString(),
      patientName: addedPatient.name,
      patientSeverity: addedPatient.severity,
      assignedAt: new Date().toISOString()
    };
    
    hospitalStorage.updateItem("beds", bedAssignment.bed.id, updatedBed);
    console.log("Updated bed with patient info:", updatedBed);
    
    // Refresh all data to update bed status
    setPatients(hospitalStorage.getData("patients"));
    setBeds(hospitalStorage.getData("beds"));
    setDoctors(hospitalStorage.getData("doctors"));

    setNewPatient({
      name: "",
      age: "",
      severity: "normal",
      phone: "",
      email: "",
      disease: "",
      doctorId: "",
      bedId: "",
      gender: "",
    });

    const doctorName = getDoctorName(doctorId);
    const bedLabel = bedAssignment.bed.label || `Bed-${bedAssignment.bed.bedNumber}`;
    
    let message = `✅ Patient ${addedPatient.name} admitted successfully!\n`;
    message += `👨‍⚕️ Doctor: ${doctorName}\n`;
    message += `🛏️ Bed: ${bedLabel}\n`;
    message += `📊 Algorithm: ${bedAssignment.algorithm}`;
    
    if (bedAssignment.displaced) {
      message += `\n⚠️ Displaced: ${bedAssignment.displaced} (lower priority)`;
    }
    
    showMessage(message, "success");
  };

  // Update patient
  const handleUpdatePatient = () => {
    if (!editingPatient.name || !editingPatient.age || !editingPatient.disease) {
      showMessage("Please fill in all required fields", "danger");
      return;
    }

    const oldPatient = patients.find(p => p.id === editingPatient.id);
    
    // If bed changed, update both old and new beds
    if (oldPatient && oldPatient.bedId !== editingPatient.bedId) {
      const allBeds = hospitalStorage.getData("beds") || [];
      
      // Clear old bed if it exists
      if (oldPatient.bedId) {
        const oldBed = allBeds.find(b => b.id.toString() === oldPatient.bedId.toString());
        if (oldBed) {
          const clearedBed = {
            ...oldBed,
            patientId: null,
            patientName: null,
            patientSeverity: null,
            assignedAt: null
          };
          hospitalStorage.updateItem("beds", oldBed.id, clearedBed);
        }
      }
      
      // Assign new bed if it exists
      if (editingPatient.bedId) {
        const newBed = allBeds.find(b => b.id.toString() === editingPatient.bedId.toString());
        if (newBed) {
          const updatedBed = {
            ...newBed,
            patientId: editingPatient.id.toString(),
            patientName: editingPatient.name,
            patientSeverity: editingPatient.severity,
            assignedAt: new Date().toISOString()
          };
          hospitalStorage.updateItem("beds", newBed.id, updatedBed);
        }
      }
    }

    hospitalStorage.updateItem("patients", editingPatient.id, editingPatient);
    setPatients(hospitalStorage.getData("patients"));
    setBeds(hospitalStorage.getData("beds"));
    setEditingPatient(null);
    showMessage(`Patient ${editingPatient.name} has been updated successfully!`);
  };

  // Delete patient
  const handleDeletePatient = (id, name) => {
    if (window.confirm(`Are you sure you want to discharge ${name}?`)) {
      // Find the patient to get their bed ID
      const patient = patients.find(p => p.id === id);
      
      // If patient has a bed assigned, clear it
      if (patient && patient.bedId) {
        const allBeds = hospitalStorage.getData("beds") || [];
        const assignedBed = allBeds.find(b => b.id.toString() === patient.bedId.toString());
        
        if (assignedBed) {
          // Clear patient info from bed
          const clearedBed = {
            ...assignedBed,
            patientId: null,
            patientName: null,
            patientSeverity: null,
            assignedAt: null
          };
          hospitalStorage.updateItem("beds", assignedBed.id, clearedBed);
          console.log("Cleared bed:", clearedBed);
        }
      }
      
      // Delete patient
      hospitalStorage.deleteItem("patients", id);
      setPatients(hospitalStorage.getData("patients"));
      setBeds(hospitalStorage.getData("beds"));
      showMessage(`Patient ${name} has been discharged!`);
    }
  };

  const getDoctorName = (id) => {
    const doctor = doctors.find((d) => d.id.toString() === id.toString());
    return doctor ? `Dr. ${doctor.name}` : "Not Assigned";
  };

  const getBedLabel = (id) => {
    if (!id) return "Not Assigned";
    const allBeds = hospitalStorage.getData("beds") || [];
    console.log("getBedLabel called with ID:", id);
    console.log("All beds available:", allBeds);
    const bed = allBeds.find((b) => b.id.toString() === id.toString());
    console.log("Found bed:", bed);
    return bed ? bed.label : `Bed Not Found (ID: ${id})`;
  };

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case 'critical':
        return <span className="severity-badge critical">🚨 Critical</span>;
      case 'serious':
        return <span className="severity-badge serious">⚠️ Serious</span>;
      default:
        return <span className="severity-badge normal">✅ Normal</span>;
    }
  };

  const getPatientStats = () => {
    const critical = patients.filter(p => p.severity === 'critical').length;
    const serious = patients.filter(p => p.severity === 'serious').length;
    const normal = patients.filter(p => p.severity === 'normal').length;
    return { critical, serious, normal, total: patients.length };
  };

  const stats = getPatientStats();

  return (
    <div className="patient-container">
      {/* Header Section */}
      <div className="patient-header">
        <button className="back-button" onClick={onBack}>
          ⬅ Back to Dashboard
        </button>
        <div className="header-content">
          <h1 className="patient-title">
            🏥 Patient Management
          </h1>
          <div className="patient-stats">
            <div className="stat-item critical">
              <span className="stat-number">{stats.critical}</span>
              <span className="stat-label">Critical</span>
            </div>
            <div className="stat-item serious">
              <span className="stat-number">{stats.serious}</span>
              <span className="stat-label">Serious</span>
            </div>
            <div className="stat-item normal">
              <span className="stat-number">{stats.normal}</span>
              <span className="stat-label">Normal</span>
            </div>
            <div className="stat-item total">
              <span className="stat-number">{stats.total}</span>
              <span className="stat-label">Total Patients</span>
            </div>
          </div>
        </div>
      </div>

      {showAlert.show && (
        <div className={`alert-message alert-${showAlert.type}`}>
          <span className="alert-icon">
            {showAlert.type === 'success' ? '✅' : '❌'}
          </span>
          {showAlert.message}
        </div>
      )}

      {/* Add/Edit Form */}
      <div className="patient-form-card">
        <div className="form-header">
          <span className="form-icon">
            {editingPatient ? "✏️" : "➕"}
          </span>
          {editingPatient ? "Edit Patient" : "Add New Patient"}
        </div>
        
        <form className="patient-form">
          <div className="form-row">
            <div className="form-group">
              <label>Patient Name *</label>
              <input
                type="text"
                placeholder="Enter patient's full name"
                value={editingPatient ? editingPatient.name : newPatient.name}
                onChange={(e) =>
                  editingPatient
                    ? setEditingPatient({ ...editingPatient, name: e.target.value })
                    : setNewPatient({ ...newPatient, name: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Age *</label>
              <input
                type="number"
                placeholder="Age in years"
                min="0"
                max="150"
                value={editingPatient ? editingPatient.age : newPatient.age}
                onChange={(e) =>
                  editingPatient
                    ? setEditingPatient({ ...editingPatient, age: e.target.value })
                    : setNewPatient({ ...newPatient, age: e.target.value })
                }
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Gender *</label>
              <select
                value={editingPatient ? editingPatient.gender : newPatient.gender}
                onChange={(e) =>
                  editingPatient
                    ? setEditingPatient({ ...editingPatient, gender: e.target.value })
                    : setNewPatient({ ...newPatient, gender: e.target.value })
                }
              >
                <option value="">-- Select Gender --</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label>Severity Level *</label>
              <select
                value={editingPatient ? editingPatient.severity : newPatient.severity}
                onChange={(e) =>
                  editingPatient
                    ? setEditingPatient({ ...editingPatient, severity: e.target.value })
                    : setNewPatient({ ...newPatient, severity: e.target.value })
                }
              >
                <option value="normal">Normal (FCFS - General Ward)</option>
                <option value="serious">Serious (Round Robin - General Ward)</option>
                <option value="critical">Critical (Priority - ICU/General)</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Medical Condition *</label>
              <input
                type="text"
                placeholder="Primary medical condition"
                value={editingPatient ? editingPatient.disease : newPatient.disease}
                onChange={(e) =>
                  editingPatient
                    ? setEditingPatient({ ...editingPatient, disease: e.target.value })
                    : setNewPatient({ ...newPatient, disease: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                placeholder="Contact number"
                value={editingPatient ? editingPatient.phone : newPatient.phone}
                onChange={(e) =>
                  editingPatient
                    ? setEditingPatient({ ...editingPatient, phone: e.target.value })
                    : setNewPatient({ ...newPatient, phone: e.target.value })
                }
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="email@example.com"
                value={editingPatient ? editingPatient.email : newPatient.email}
                onChange={(e) =>
                  editingPatient
                    ? setEditingPatient({ ...editingPatient, email: e.target.value })
                    : setNewPatient({ ...newPatient, email: e.target.value })
                }
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group full-width">
              <label>Assign Doctor</label>
              <select
                value={editingPatient ? editingPatient.doctorId : newPatient.doctorId}
                onChange={(e) =>
                  editingPatient
                    ? setEditingPatient({ ...editingPatient, doctorId: e.target.value })
                    : setNewPatient({ ...newPatient, doctorId: e.target.value })
                }
              >
                <option value="">Auto-assign based on condition</option>
                {getAvailableDoctors().map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    Dr. {doc.name} ({doc.specialization})
                  </option>
                ))}
              </select>
              <small className="form-hint">
                {getAvailableDoctors().length === 0 
                  ? "⚠️ No doctors currently available. Auto-assignment disabled."
                  : "Leave blank for automatic assignment based on specialization"}
              </small>
            </div>
          </div>

          <div className="form-actions">
            {editingPatient ? (
              <>
                <button type="button" className="btn btn-success" onClick={handleUpdatePatient}>
                  <span className="btn-icon">💾</span>
                  Update Patient
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingPatient(null)}>
                  Cancel
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={handleAddPatient}>
                <span className="btn-icon">➕</span>
                Add Patient
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Patient List */}
      {patients.length > 0 ? (
        <div className="patients-section">
          <h2 className="section-title">Current Patients ({patients.length})</h2>
          <div className="patients-grid">
            {patients.map((patient) => (
              <div key={patient.id} className="patient-card">
                <div className="patient-card-header">
                  <div className="patient-info">
                    <h3 className="patient-name">
                      <span className="patient-icon">👤</span>
                      {patient.name}
                    </h3>
                    {getSeverityBadge(patient.severity)}
                  </div>
                </div>
                
                <div className="patient-details">
                  <div className="detail-item">
                    <span className="detail-label">Age:</span>
                    <span className="detail-value">{patient.age} years</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Condition:</span>
                    <span className="detail-value">{patient.disease}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Doctor:</span>
                    <span className="detail-value doctor-name">{getDoctorName(patient.doctorId)}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Bed:</span>
                    <span className="detail-value bed-label">{getBedLabel(patient.bedId)}</span>
                  </div>
                  {patient.phone && (
                    <div className="detail-item">
                      <span className="detail-label">Phone:</span>
                      <span className="detail-value">{patient.phone}</span>
                    </div>
                  )}
                  {patient.email && (
                    <div className="detail-item">
                      <span className="detail-label">Email:</span>
                      <span className="detail-value">{patient.email}</span>
                    </div>
                  )}
                </div>

                <div className="card-actions">
                  <button 
                    className="btn btn-outline-primary btn-sm" 
                    onClick={() => setEditingPatient(patient)}
                  >
                    <span className="btn-icon">✏️</span>
                    Edit
                  </button>
                  <button 
                    className="btn btn-outline-danger btn-sm" 
                    onClick={() => handleDeletePatient(patient.id, patient.name)}
                  >
                    <span className="btn-icon">🗑️</span>
                    Discharge
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">🏥</div>
          <h3>No Patients Admitted Yet</h3>
          <p>Start by adding your first patient using the form above.</p>
          <div className="empty-tips">
            <div className="tip">
              <span className="tip-icon">💡</span>
              <span>Doctors are automatically assigned based on specialization</span>
            </div>
            <div className="tip">
              <span className="tip-icon">🛏️</span>
              <span>Beds are allocated based on severity level</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Patient;