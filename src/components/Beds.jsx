import React, { useEffect, useState } from "react";
import hospitalStorage from "../utils/dataStorage";
import "./Beds-modern.css";

function Beds({ onBack }) {
  const [wards, setWards] = useState([]);
  const [beds, setBeds] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedWard, setSelectedWard] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formType, setFormType] = useState('ward'); // 'ward' or 'bed'
  const [newWard, setNewWard] = useState({
    name: "",
    type: "General",
    capacity: "",
    description: ""
  });
  const [newBed, setNewBed] = useState({
    wardId: "",
    bedNumber: "",
    rate: "",
    status: "Available"
  });
  const [editingItem, setEditingItem] = useState(null);
  const [showAlert, setShowAlert] = useState({ show: false, message: "", type: "" });
  const [hoveredBed, setHoveredBed] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedWardForAssignment, setSelectedWardForAssignment] = useState("");
  const [unassignedPatients, setUnassignedPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [assignmentTiming, setAssignmentTiming] = useState("");

  // Load data
  useEffect(() => {
    const loadedWards = hospitalStorage.getData("wards") || [];
    const loadedBeds = hospitalStorage.getData("beds") || [];
    const loadedPatients = hospitalStorage.getData("patients") || [];
    
    // Clean up beds with invalid patient IDs
    const validBeds = loadedBeds.map(bed => {
      if (bed.patientId) {
        const patientExists = loadedPatients.find(p => p.id.toString() === bed.patientId.toString());
        if (!patientExists) {
          console.warn(`Bed ${bed.label} has invalid patient ID ${bed.patientId}. Clearing patient assignment.`);
          return { ...bed, patientId: null, patientName: null, patientSeverity: null };
        }
      }
      return bed;
    });
    
    // Save cleaned data if any changes were made
    if (JSON.stringify(validBeds) !== JSON.stringify(loadedBeds)) {
      hospitalStorage.saveData("beds", validBeds);
    }
    
    setWards(loadedWards);
    setBeds(validBeds);
    setPatients(loadedPatients);
    loadUnassignedPatients();
  }, []);

  // Load patients without beds
  const loadUnassignedPatients = () => {
    const allPatients = hospitalStorage.getData("patients") || [];
    const allBeds = hospitalStorage.getData("beds") || [];
    
    const unassigned = allPatients.filter(patient => {
      return !allBeds.find(bed => bed.patientId === patient.id.toString());
    });
    
    // Sort by severity: critical > serious > normal
    const sortedUnassigned = unassigned.sort((a, b) => {
      const severityOrder = { critical: 3, serious: 2, normal: 1 };
      return severityOrder[b.severity] - severityOrder[a.severity];
    });
    
    setUnassignedPatients(sortedUnassigned);
  };
  const showMessage = (message, type = "success") => {
    setShowAlert({ show: true, message, type });
    setTimeout(() => setShowAlert({ show: false, message: "", type: "" }), 4000);
  };

  // Assign patient to bed
  const handleAssignPatient = () => {
    if (!selectedWardForAssignment || !selectedPatient) {
      showMessage("Please select both ward and patient", "danger");
      return;
    }

    const patient = unassignedPatients.find(p => p.id.toString() === selectedPatient);
    const wardBeds = beds.filter(b => b.wardId === selectedWardForAssignment);
    const availableBeds = wardBeds.filter(b => !b.patientId);

    if (availableBeds.length === 0) {
      showMessage("No beds available in selected ward!", "danger");
      return;
    }

    // Find best bed based on patient severity
    let assignedBed;
    if (patient.severity === 'critical') {
      // Priority: ICU bed first, then any available
      assignedBed = availableBeds.find(b => b.type === 'ICU') || availableBeds[0];
    } else if (patient.severity === 'serious') {
      // Round robin for serious patients
      const seriousPatientCount = patients.filter(p => p.severity === 'serious').length;
      assignedBed = availableBeds[seriousPatientCount % availableBeds.length];
    } else {
      // FCFS for normal patients
      assignedBed = availableBeds[0];
    }

    // Update bed with patient assignment
    const updatedBed = {
      ...assignedBed,
      patientId: patient.id.toString(),
      patientName: patient.name,
      assignedAt: new Date().toISOString(),
      estimatedDischarge: calculateDischargeTime(patient.severity, assignmentTiming)
    };

    hospitalStorage.updateItem("beds", assignedBed.id, updatedBed);
    setBeds(hospitalStorage.getData("beds"));
    loadUnassignedPatients();

    // Reset form
    setSelectedWardForAssignment("");
    setSelectedPatient("");
    setAssignmentTiming("");
    setShowAssignModal(false);

    showMessage(`Patient ${patient.name} assigned to bed ${assignedBed.label} successfully!`);
  };

  // Calculate estimated discharge time
  const calculateDischargeTime = (severity, customTiming) => {
    const now = new Date();
    let daysToAdd;
    
    if (customTiming) {
      daysToAdd = parseInt(customTiming);
    } else {
      // Default timing based on severity
      switch (severity) {
        case 'critical': daysToAdd = 7; break;
        case 'serious': daysToAdd = 4; break;
        default: daysToAdd = 2; break;
      }
    }
    
    const dischargeDate = new Date(now);
    dischargeDate.setDate(dischargeDate.getDate() + daysToAdd);
    return dischargeDate.toISOString();
  };

  // Discharge patient from bed
  const handleDischargePatient = (bedId, patientName) => {
    if (window.confirm(`Are you sure you want to discharge ${patientName} from this bed?`)) {
      const bed = beds.find(b => b.id === bedId);
      const updatedBed = {
        ...bed,
        patientId: null,
        patientName: null,
        assignedAt: null,
        estimatedDischarge: null
      };
      
      hospitalStorage.updateItem("beds", bedId, updatedBed);
      setBeds(hospitalStorage.getData("beds"));
      loadUnassignedPatients();
      showMessage(`${patientName} has been discharged successfully!`);
    }
  };
  // Add new ward
  const handleAddWard = () => {
    if (!newWard.name || !newWard.capacity) {
      showMessage("Please fill in all required fields", "danger");
      return;
    }

    const wardToSave = { 
      ...newWard, 
      capacity: parseInt(newWard.capacity),
      bedsCount: 0,
      occupiedBeds: 0
    };
    
    const addedWard = hospitalStorage.addItem("wards", wardToSave);
    setWards(hospitalStorage.getData("wards"));

    setNewWard({
      name: "",
      type: "General",
      capacity: "",
      description: ""
    });

    setShowAddForm(false);
    showMessage(`Ward "${addedWard.name}" has been created successfully!`);
  };

  // Add new bed
  const handleAddBed = () => {
    if (!newBed.wardId || !newBed.bedNumber || !newBed.rate) {
      showMessage("Please fill in all required fields", "danger");
      return;
    }

    // Check if bed number already exists in the ward
    const existingBed = beds.find(b => 
      b.wardId === newBed.wardId && b.bedNumber === newBed.bedNumber
    );
    
    if (existingBed) {
      showMessage("Bed number already exists in this ward", "danger");
      return;
    }

    const ward = wards.find(w => w.id.toString() === newBed.wardId);
    const wardBeds = beds.filter(b => b.wardId === newBed.wardId);
    
    if (wardBeds.length >= ward.capacity) {
      showMessage(`Ward capacity (${ward.capacity}) reached!`, "danger");
      return;
    }

    const bedToSave = { 
      ...newBed, 
      rate: parseFloat(newBed.rate),
      label: `${ward.name}-${newBed.bedNumber}`,
      wardName: ward.name
    };
    
    const addedBed = hospitalStorage.addItem("beds", bedToSave);
    setBeds(hospitalStorage.getData("beds"));

    // Update ward bed count
    const updatedWard = { ...ward, bedsCount: wardBeds.length + 1 };
    hospitalStorage.updateItem("wards", ward.id, updatedWard);
    setWards(hospitalStorage.getData("wards"));

    setNewBed({
      wardId: "",
      bedNumber: "",
      type: "Normal",
      rate: "",
      status: "Available"
    });

    setShowAddForm(false);
    showMessage(`Bed ${addedBed.label} has been added successfully!`);
  };

  // Update item
  const handleUpdateItem = () => {
    if (formType === 'ward') {
      if (!editingItem.name || !editingItem.capacity) {
        showMessage("Please fill in all required fields", "danger");
        return;
      }
      hospitalStorage.updateItem("wards", editingItem.id, editingItem);
      setWards(hospitalStorage.getData("wards"));
      showMessage(`Ward "${editingItem.name}" updated successfully!`);
    } else {
      if (!editingItem.bedNumber || !editingItem.rate) {
        showMessage("Please fill in all required fields", "danger");
        return;
      }
      hospitalStorage.updateItem("beds", editingItem.id, editingItem);
      setBeds(hospitalStorage.getData("beds"));
      showMessage(`Bed ${editingItem.label} updated successfully!`);
    }
    setEditingItem(null);
  };

  // Delete ward
  const handleDeleteWard = (id, name) => {
    const wardBeds = beds.filter(b => b.wardId === id.toString());
    if (wardBeds.length > 0) {
      showMessage("Cannot delete ward with existing beds. Remove beds first.", "danger");
      return;
    }

    if (window.confirm(`Are you sure you want to delete ward "${name}"?`)) {
      hospitalStorage.deleteItem("wards", id);
      setWards(hospitalStorage.getData("wards"));
      showMessage(`Ward "${name}" has been deleted!`);
    }
  };

  // Delete bed
  const handleDeleteBed = (id, label) => {
    const bed = beds.find(b => b.id === id);
    const occupiedPatient = patients.find(p => p.bedId === id.toString());
    
    if (occupiedPatient) {
      showMessage("Cannot delete occupied bed. Discharge patient first.", "danger");
      return;
    }

    if (window.confirm(`Are you sure you want to delete bed "${label}"?`)) {
      hospitalStorage.deleteItem("beds", id);
      setBeds(hospitalStorage.getData("beds"));

      // Update ward bed count
      const ward = wards.find(w => w.id.toString() === bed.wardId);
      if (ward) {
        const updatedWard = { ...ward, bedsCount: ward.bedsCount - 1 };
        hospitalStorage.updateItem("wards", ward.id, updatedWard);
        setWards(hospitalStorage.getData("wards"));
      }

      showMessage(`Bed "${label}" has been deleted!`);
    }
  };

  // Get bed occupancy info
  const getBedOccupancy = (bedId) => {
    const bed = beds.find(b => b.id === bedId);
    if (bed && bed.patientId) {
      return patients.find(p => p.id.toString() === bed.patientId);
    }
    return null;
  };

  // Get ward statistics
  const getWardStats = (wardId) => {
    const wardBeds = beds.filter(b => b.wardId === wardId.toString());
    const occupiedBeds = wardBeds.filter(b => b.patientId).length;
    
    return {
      total: wardBeds.length,
      occupied: occupiedBeds,
      available: wardBeds.length - occupiedBeds
    };
  };

  // Get bed status class
  const getBedStatusClass = (bed) => {
    if (bed.patientId) {
      const patient = patients.find(p => p.id.toString() === bed.patientId);
      if (!patient) return 'bed-occupied';
      
      switch (patient.severity) {
        case 'critical': return 'bed-critical';
        case 'serious': return 'bed-serious';
        default: return 'bed-occupied';
      }
    }
    return 'bed-available';
  };

  // Calculate estimated discharge time (mock calculation)
  const getEstimatedDischarge = (patient) => {
    if (!patient || !patient.estimatedDischarge) return null;
    
    const dischargeDate = new Date(patient.estimatedDischarge);
    
    const timeLeft = dischargeDate - new Date();
    const daysLeft = Math.ceil(timeLeft / (1000 * 60 * 60 * 24));
    
    return daysLeft > 0 ? `${daysLeft} days` : 'Due for discharge';
  };

  const currentItem = editingItem || (formType === 'ward' ? newWard : newBed);
  const isEditing = !!editingItem;

  return (
    <div className="beds-container">
      {/* Header */}
      <div className="beds-header">
        <button className="back-button" onClick={onBack}>
          ⬅ Back to Dashboard
        </button>
        <div className="header-content">
          <h1 className="beds-title">
            🏥 Bed Management System
          </h1>
          <div className="header-stats">
            <div className="stat-item total">
              <span className="stat-number">{wards.length}</span>
              <span className="stat-label">Total Wards</span>
            </div>
            <div className="stat-item available">
              <span className="stat-number">{beds.length}</span>
              <span className="stat-label">Total Beds</span>
            </div>
            <div className="stat-item occupied">
              <span className="stat-number">
                {beds.filter(b => patients.find(p => p.bedId === b.id.toString())).length}
              </span>
              <span className="stat-label">Occupied</span>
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

      {/* Action Buttons */}
      <div className="action-buttons">
        <button 
          className="btn btn-primary"
          onClick={() => {
            setFormType('ward');
            setShowAddForm(true);
            setEditingItem(null);
          }}
        >
          <span className="btn-icon">🏢</span>
          Add New Ward
        </button>
        <button 
          className="btn btn-success"
          onClick={() => {
            setFormType('bed');
            setShowAddForm(true);
            setEditingItem(null);
          }}
          disabled={wards.length === 0}
        >
          <span className="btn-icon">🛏️</span>
          Add New Bed
        </button>
        <button 
          className="btn btn-primary"
          onClick={() => {
            setShowAssignModal(true);
            loadUnassignedPatients();
          }}
          disabled={wards.length === 0 || beds.length === 0}
        >
          <span className="btn-icon">👥</span>
          Assign Patient ({unassignedPatients.length} waiting)
        </button>
      </div>

      {/* Patient Assignment Modal */}
      {showAssignModal && (
        <div className="form-modal">
          <div className="form-card">
            <div className="form-header">
              <span className="form-icon">👥</span>
              Assign Patient to Bed
              <button 
                className="close-btn"
                onClick={() => {
                  setShowAssignModal(false);
                  setSelectedWardForAssignment("");
                  setSelectedPatient("");
                  setAssignmentTiming("");
                }}
              >
                ✕
              </button>
            </div>
            
            <div className="form-content">
              <div className="form-grid">
                <div className="form-group">
                  <label>Select Ward *</label>
                  <select
                    value={selectedWardForAssignment}
                    onChange={(e) => setSelectedWardForAssignment(e.target.value)}
                  >
                    <option value="">-- Select Ward --</option>
                    {wards.map((ward) => {
                      const stats = getWardStats(ward.id);
                      return (
                        <option key={ward.id} value={ward.id.toString()}>
                          {ward.name} ({stats.available} beds available)
                        </option>
                      );
                    })}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Select Patient *</label>
                  <select
                    value={selectedPatient}
                    onChange={(e) => setSelectedPatient(e.target.value)}
                  >
                    <option value="">-- Select Patient --</option>
                    {unassignedPatients.map((patient) => (
                      <option key={patient.id} value={patient.id.toString()}>
                        {patient.name} - {patient.severity.toUpperCase()} ({patient.disease})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group full-width">
                  <label>Expected Stay (Days)</label>
                  <input
                    type="number"
                    placeholder="Leave blank for auto-calculation based on severity"
                    min="1"
                    max="30"
                    value={assignmentTiming}
                    onChange={(e) => setAssignmentTiming(e.target.value)}
                  />
                  <small style={{ color: '#718096', fontSize: '0.8rem', fontStyle: 'italic' }}>
                    Auto: Critical (7 days), Serious (4 days), Normal (2 days)
                  </small>
                </div>
              </div>
              
              {unassignedPatients.length === 0 && (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '20px', 
                  background: '#f7fafc', 
                  borderRadius: '10px',
                  color: '#718096'
                }}>
                  <span style={{ fontSize: '2rem', display: 'block', marginBottom: '10px' }}>✅</span>
                  All patients have been assigned beds!
                </div>
              )}
              
              <div className="form-actions">
                <button 
                  className="btn btn-primary" 
                  onClick={handleAssignPatient}
                  disabled={!selectedWardForAssignment || !selectedPatient}
                >
                  <span className="btn-icon">✅</span>
                  Assign Patient
                </button>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => {
                    setShowAssignModal(false);
                    setSelectedWardForAssignment("");
                    setSelectedPatient("");
                    setAssignmentTiming("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Form */}
      {(showAddForm || editingItem) && (
        <div className="form-modal">
          <div className="form-card">
            <div className="form-header">
              <span className="form-icon">
                {formType === 'ward' ? '🏢' : '🛏️'}
              </span>
              {isEditing 
                ? `Edit ${formType === 'ward' ? 'Ward' : 'Bed'}` 
                : `Add New ${formType === 'ward' ? 'Ward' : 'Bed'}`
              }
              <button 
                className="close-btn"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingItem(null);
                }}
              >
                ✕
              </button>
            </div>
            
            <div className="form-content">
              {formType === 'ward' ? (
                <div className="form-grid">
                  <div className="form-group">
                    <label>Ward Name *</label>
                    <input
                      type="text"
                      placeholder="e.g., General Ward, ICU, Emergency"
                      value={currentItem.name}
                      onChange={(e) =>
                        isEditing
                          ? setEditingItem({ ...editingItem, name: e.target.value })
                          : setNewWard({ ...newWard, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Ward Type *</label>
                    <select
                      value={currentItem.type}
                      onChange={(e) =>
                        isEditing
                          ? setEditingItem({ ...editingItem, type: e.target.value })
                          : setNewWard({ ...newWard, type: e.target.value })
                      }
                    >
                      <option value="General">General Ward</option>
                      <option value="ICU">ICU</option>
                      <option value="Emergency">Emergency</option>
                      <option value="Pediatric">Pediatric</option>
                      <option value="Maternity">Maternity</option>
                      <option value="Surgery">Surgery</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Bed Capacity *</label>
                    <input
                      type="number"
                      placeholder="Maximum number of beds"
                      min="1"
                      max="100"
                      value={currentItem.capacity}
                      onChange={(e) =>
                        isEditing
                          ? setEditingItem({ ...editingItem, capacity: e.target.value })
                          : setNewWard({ ...newWard, capacity: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group full-width">
                    <label>Description</label>
                    <textarea
                      placeholder="Brief description of the ward"
                      rows="3"
                      value={currentItem.description}
                      onChange={(e) =>
                        isEditing
                          ? setEditingItem({ ...editingItem, description: e.target.value })
                          : setNewWard({ ...newWard, description: e.target.value })
                      }
                    />
                  </div>
                </div>
              ) : (
                <div className="form-grid">
                  <div className="form-group">
                    <label>Select Ward *</label>
                    <select
                      value={currentItem.wardId}
                      onChange={(e) =>
                        isEditing
                          ? setEditingItem({ ...editingItem, wardId: e.target.value })
                          : setNewBed({ ...newBed, wardId: e.target.value })
                      }
                      disabled={isEditing}
                    >
                      <option value="">-- Select Ward --</option>
                      {wards.map((ward) => (
                        <option key={ward.id} value={ward.id}>
                          {ward.name} ({getWardStats(ward.id).available} available)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Bed Number *</label>
                    <input
                      type="text"
                      placeholder="e.g., 101, A1, B2"
                      value={currentItem.bedNumber}
                      onChange={(e) =>
                        isEditing
                          ? setEditingItem({ ...editingItem, bedNumber: e.target.value })
                          : setNewBed({ ...newBed, bedNumber: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Rate per Day *</label>
                    <input
                      type="number"
                      placeholder="Daily rate in currency"
                      min="0"
                      step="0.01"
                      value={currentItem.rate}
                      onChange={(e) =>
                        isEditing
                          ? setEditingItem({ ...editingItem, rate: e.target.value })
                          : setNewBed({ ...newBed, rate: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}
              
              <div className="form-actions">
                {isEditing ? (
                  <>
                    <button className="btn btn-success" onClick={handleUpdateItem}>
                      <span className="btn-icon">💾</span>
                      Update {formType === 'ward' ? 'Ward' : 'Bed'}
                    </button>
                    <button 
                      className="btn btn-secondary" 
                      onClick={() => setEditingItem(null)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button 
                      className="btn btn-primary" 
                      onClick={formType === 'ward' ? handleAddWard : handleAddBed}
                    >
                      <span className="btn-icon">➕</span>
                      Add {formType === 'ward' ? 'Ward' : 'Bed'}
                    </button>
                    <button 
                      className="btn btn-secondary" 
                      onClick={() => setShowAddForm(false)}
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Wards and Beds Display */}
      {wards.length > 0 ? (
        <div className="wards-section">
          <h2 className="section-title">Hospital Wards & Bed Layout</h2>
          
          {wards.map((ward) => {
            const wardBeds = beds.filter(b => b.wardId === ward.id.toString());
            const stats = getWardStats(ward.id);
            
            return (
              <div key={ward.id} className="ward-container">
                <div className="ward-header">
                  <div className="ward-info">
                    <h3 className="ward-name">
                      <span className="ward-icon">🏢</span>
                      {ward.name}
                      <span className="ward-type-badge">{ward.type}</span>
                    </h3>
                    <p className="ward-description">{ward.description}</p>
                  </div>
                  
                  <div className="ward-stats">
                    <div className="ward-stat available">
                      <span className="stat-number">{stats.available}</span>
                      <span className="stat-label">Available</span>
                    </div>
                    <div className="ward-stat occupied">
                      <span className="stat-number">{stats.occupied}</span>
                      <span className="stat-label">Occupied</span>
                    </div>
                    <div className="ward-stat total">
                      <span className="stat-number">{stats.total}</span>
                      <span className="stat-label">Total Beds</span>
                    </div>
                  </div>
                  
                  <div className="ward-actions">
                    <button 
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => {
                        setFormType('ward');
                        setEditingItem(ward);
                      }}
                    >
                      <span className="btn-icon">✏️</span>
                      Edit
                    </button>
                    <button 
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => handleDeleteWard(ward.id, ward.name)}
                    >
                      <span className="btn-icon">🗑️</span>
                      Delete
                    </button>
                  </div>
                </div>

                {wardBeds.length > 0 ? (
                  <div className="beds-grid">
                    {wardBeds.map((bed) => {
                      const patient = getBedOccupancy(bed.id);
                      const bedClass = getBedStatusClass(bed);
                      
                      return (
                        <div
                          key={bed.id}
                          className={`bed-card ${bedClass}`}
                          onMouseEnter={() => setHoveredBed(bed.id)}
                          onMouseLeave={() => setHoveredBed(null)}
                        >
                          <div className="bed-visual">
                            <div className="bed-icon">🛏️</div>
                            <div className="bed-number">{bed.bedNumber}</div>
                          </div>
                          
                          {bed.patientId && (() => {
                            const patient = patients.find(p => p.id.toString() === bed.patientId);
                            return patient ? (
                              <div className="bed-patient-name">
                                👤 {patient.name}
                              </div>
                            ) : null;
                          })()}
                          
                          <div className="bed-info">
                            <div className="bed-rate">₹{bed.rate}/day</div>
                          </div>

                          <div className="bed-actions">
                            <button 
                              className="btn btn-outline-primary btn-xs"
                              onClick={() => {
                                setFormType('bed');
                                setEditingItem(bed);
                              }}
                            >
                              ✏️
                            </button>
                            <button 
                              className="btn btn-outline-danger btn-xs"
                              onClick={() => handleDeleteBed(bed.id, bed.label)}
                            >
                              🗑️
                            </button>
                            {bed.patientId && (
                              <button 
                                className="btn btn-outline-success btn-xs"
                                onClick={() => handleDischargePatient(bed.id, bed.patientName)}
                                title="Discharge Patient"
                              >
                                🏥
                              </button>
                            )}
                          </div>

                          {/* Hover Tooltip */}
                          {hoveredBed === bed.id && (
                            <div className="bed-tooltip">
                              <div className="tooltip-header">
                                <strong>Bed {bed.label}</strong>
                                <span className={`status-badge ${bedClass}`}>
                                  {bed.patientId ? 'Occupied' : 'Available'}
                                </span>
                              </div>
                              
                              {bed.patientId ? (
                                (() => {
                                  const patient = patients.find(p => p.id.toString() === bed.patientId);
                                  return patient ? (
                                <div className="patient-details">
                                  <p><strong>Patient:</strong> {patient.name}</p>
                                  <p><strong>Age:</strong> {patient.age} years</p>
                                  <p><strong>Condition:</strong> {patient.disease}</p>
                                  <p><strong>Severity:</strong> 
                                    <span className={`severity-${patient.severity}`}>
                                      {patient.severity.toUpperCase()}
                                    </span>
                                  </p>
                                  <p><strong>Estimated Discharge:</strong> {getEstimatedDischarge(bed)}</p>
                                  <p><strong>Assigned:</strong> {new Date(bed.assignedAt).toLocaleDateString()}</p>
                                </div>
                                  ) : (
                                    <div className="patient-details">
                                      <p><strong>Patient:</strong> {bed.patientName}</p>
                                      <p><strong>Status:</strong> Patient data not found</p>
                                    </div>
                                  );
                                })()
                              ) : (
                                <div className="bed-details">
                                  <p><strong>Rate:</strong> ₹{bed.rate}/day</p>
                                  <p><strong>Status:</strong> Ready for admission</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-beds">
                    <div className="empty-icon">🛏️</div>
                    <p>No beds added to this ward yet.</p>
                    <button 
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setFormType('bed');
                        setNewBed({ ...newBed, wardId: ward.id.toString() });
                        setShowAddForm(true);
                      }}
                    >
                      Add First Bed
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">🏥</div>
          <h3>No Wards Created Yet</h3>
          <p>Start by creating your first hospital ward to manage beds effectively.</p>
          <div className="empty-tips">
            <div className="tip">
              <span className="tip-icon">💡</span>
              <span>Create wards based on medical specialties (ICU, General, Emergency)</span>
            </div>
            <div className="tip">
              <span className="tip-icon">🛏️</span>
              <span>Add beds to wards with different types and rates</span>
            </div>
            <div className="tip">
              <span className="tip-icon">👥</span>
              <span>Track patient occupancy and bed availability in real-time</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Beds;