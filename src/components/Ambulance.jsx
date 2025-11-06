import React, { useState, useEffect } from "react";
import hospitalStorage from "../utils/dataStorage";
import "./Ambulance-modern.css";

function Ambulance({ onBack }) {
  const [ambulances, setAmbulances] = useState([]);
  const [emergencyCalls, setEmergencyCalls] = useState([]);
  const [patients, setPatients] = useState([]);
  const [showAddAmbulance, setShowAddAmbulance] = useState(false);
  const [showEmergencyCall, setShowEmergencyCall] = useState(false);
  const [newAmbulance, setNewAmbulance] = useState({
    vehicleNumber: "",
    driverName: "",
    paramedic: "",
    status: "Available",
    location: "Hospital Base"
  });
  const [newCall, setNewCall] = useState({
    patientName: "",
    location: "",
    severity: "Critical",
    description: "",
    contactNumber: "",
    estimatedDistance: ""
  });
  const [editingAmbulance, setEditingAmbulance] = useState(null);
  const [showAlert, setShowAlert] = useState({ show: false, message: "", type: "" });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const ambulanceData = hospitalStorage.getData("ambulances") || [];
    const callsData = hospitalStorage.getData("emergencyCalls") || [];
    const patientsData = hospitalStorage.getData("patients") || [];
    setAmbulances(ambulanceData);
    setEmergencyCalls(callsData);
    setPatients(patientsData);
  };

  // Priority Scheduling Algorithm for Ambulance Dispatch
  const dispatchAmbulanceByPriority = (call) => {
    // Priority levels: Critical = 1 (highest), Serious = 2, Moderate = 3, Minor = 4
    const severityPriority = {
      "Critical": 1,
      "Serious": 2,
      "Moderate": 3,
      "Minor": 4
    };

    const callPriority = severityPriority[call.severity];
    
    // Find available ambulance
    let availableAmbulance = ambulances.find(amb => amb.status === "Available");

    if (availableAmbulance) {
      // Direct assignment - ambulance is free
      return {
        ambulance: availableAmbulance,
        action: "assigned",
        message: `${availableAmbulance.vehicleNumber} dispatched immediately for ${call.severity} emergency`
      };
    }

    // No available ambulance - check for preemption
    // Can preempt if current call is higher priority (lower number)
    const busyAmbulances = ambulances.filter(amb => amb.status === "En Route" && amb.assignedCallId);
    
    for (let ambulance of busyAmbulances) {
      const currentCall = emergencyCalls.find(c => c.id === ambulance.assignedCallId);
      if (currentCall) {
        const currentPriority = severityPriority[currentCall.severity];
        
        // Preempt if new call has higher priority (lower number)
        if (callPriority < currentPriority) {
          return {
            ambulance: ambulance,
            action: "preempted",
            preemptedCall: currentCall,
            message: `${ambulance.vehicleNumber} redirected from ${currentCall.severity} to ${call.severity} emergency (Higher Priority)`
          };
        }
      }
    }

    // No ambulance available and no preemption possible
    return {
      ambulance: null,
      action: "queued",
      message: `All ambulances busy with equal/higher priority calls. Added to queue (Position: ${getQueuePosition(call)})`
    };
  };

  const getQueuePosition = (call) => {
    const severityPriority = {
      "Critical": 1,
      "Serious": 2,
      "Moderate": 3,
      "Minor": 4
    };

    const queuedCalls = emergencyCalls.filter(c => c.status === "Waiting");
    const callPriority = severityPriority[call.severity];
    
    let position = 1;
    queuedCalls.forEach(c => {
      if (severityPriority[c.severity] < callPriority) {
        position++;
      }
    });

    return position;
  };

  const handleAddAmbulance = (e) => {
    e.preventDefault();
    
    if (!newAmbulance.vehicleNumber || !newAmbulance.driverName) {
      showAlertMessage("Please fill in all required fields", "danger");
      return;
    }

    const ambulance = {
      ...newAmbulance,
      id: Date.now(),
      createdAt: new Date().toISOString()
    };

    const updatedAmbulances = [...ambulances, ambulance];
    hospitalStorage.saveData("ambulances", updatedAmbulances);
    setAmbulances(updatedAmbulances);
    
    setNewAmbulance({
      vehicleNumber: "",
      type: "Basic Life Support (BLS)",
      driverName: "",
      paramedic: "",
      status: "Available",
      location: "Hospital Base"
    });
    setShowAddAmbulance(false);
    showAlertMessage("Ambulance added successfully!", "success");
  };

  const handleEmergencyCall = (e) => {
    e.preventDefault();
    
    if (!newCall.patientName || !newCall.location || !newCall.contactNumber) {
      showAlertMessage("Please fill in all required fields", "danger");
      return;
    }

    const call = {
      ...newCall,
      id: Date.now(),
      status: "Waiting",
      timestamp: new Date().toISOString(),
      waitTime: 0
    };

    // Apply Priority Scheduling Algorithm
    const dispatchResult = dispatchAmbulanceByPriority(call);

    if (dispatchResult.action === "assigned") {
      // Update ambulance status
      call.status = "Dispatched";
      call.assignedAmbulance = dispatchResult.ambulance.vehicleNumber;
      call.dispatchTime = new Date().toISOString();
      
      const updatedAmbulances = ambulances.map(amb => 
        amb.id === dispatchResult.ambulance.id 
          ? { ...amb, status: "En Route", assignedCallId: call.id, currentLocation: call.location }
          : amb
      );
      
      const updatedCalls = [...emergencyCalls, call];
      hospitalStorage.saveData("ambulances", updatedAmbulances);
      hospitalStorage.saveData("emergencyCalls", updatedCalls);
      setAmbulances(updatedAmbulances);
      setEmergencyCalls(updatedCalls);

    } else if (dispatchResult.action === "preempted") {
      // Preemption: Redirect ambulance to higher priority call
      call.status = "Dispatched (Preempted)";
      call.assignedAmbulance = dispatchResult.ambulance.vehicleNumber;
      call.dispatchTime = new Date().toISOString();
      
      // Update preempted call to waiting and remove ambulance assignment
      const updatedCalls = emergencyCalls.map(c => 
        c.id === dispatchResult.preemptedCall.id 
          ? { 
              ...c, 
              status: "Waiting (Preempted)", 
              assignedAmbulance: undefined,
              preemptedAt: new Date().toISOString() 
            }
          : c
      );
      
      const updatedAmbulances = ambulances.map(amb => 
        amb.id === dispatchResult.ambulance.id 
          ? { ...amb, assignedCallId: call.id, currentLocation: call.location }
          : amb
      );
      
      hospitalStorage.saveData("emergencyCalls", [...updatedCalls, call]);
      hospitalStorage.saveData("ambulances", updatedAmbulances);
      setEmergencyCalls([...updatedCalls, call]);
      setAmbulances(updatedAmbulances);
      
    } else {
      // Queued - no ambulance available
      const updatedCalls = [...emergencyCalls, call];
      hospitalStorage.saveData("emergencyCalls", updatedCalls);
      setEmergencyCalls(updatedCalls);
    }
    
    setNewCall({
      patientName: "",
      location: "",
      severity: "Critical",
      description: "",
      contactNumber: "",
      estimatedDistance: ""
    });
    setShowEmergencyCall(false);
    showAlertMessage(dispatchResult.message, dispatchResult.action === "queued" ? "warning" : "success");
  };

  const handleCompleteCall = (callId) => {
    const call = emergencyCalls.find(c => c.id === callId);
    if (!call) return;

    // Mark call as completed
    const updatedCalls = emergencyCalls.map(c => 
      c.id === callId ? { ...c, status: "Completed", completedAt: new Date().toISOString() } : c
    );

    // Free up the ambulance
    const updatedAmbulances = ambulances.map(amb => 
      amb.assignedCallId === callId 
        ? { ...amb, status: "Available", assignedCallId: null, currentLocation: "Hospital Base" }
        : amb
    );

    // Check if there are waiting calls that can be dispatched
    const waitingCalls = updatedCalls.filter(c => c.status === "Waiting" || c.status === "Waiting (Preempted)");
    
    if (waitingCalls.length > 0) {
      // Sort by priority (Critical > Serious > Moderate > Minor)
      const prioritySorted = waitingCalls.sort((a, b) => {
        const priority = { "Critical": 1, "Serious": 2, "Moderate": 3, "Minor": 4 };
        return priority[a.severity] - priority[b.severity];
      });

      const nextCall = prioritySorted[0];
      const freeAmbulance = updatedAmbulances.find(amb => amb.status === "Available");

      if (freeAmbulance) {
        // Dispatch to next waiting call
        const finalCalls = updatedCalls.map(c => 
          c.id === nextCall.id 
            ? { ...c, status: "Dispatched", assignedAmbulance: freeAmbulance.vehicleNumber, dispatchTime: new Date().toISOString() }
            : c
        );

        const finalAmbulances = updatedAmbulances.map(amb => 
          amb.id === freeAmbulance.id 
            ? { ...amb, status: "En Route", assignedCallId: nextCall.id, currentLocation: nextCall.location }
            : amb
        );

        hospitalStorage.saveData("emergencyCalls", finalCalls);
        hospitalStorage.saveData("ambulances", finalAmbulances);
        setEmergencyCalls(finalCalls);
        setAmbulances(finalAmbulances);
        showAlertMessage(`Call completed! ${freeAmbulance.vehicleNumber} dispatched to next priority call.`, "success");
        return;
      }
    }

    hospitalStorage.saveData("emergencyCalls", updatedCalls);
    hospitalStorage.saveData("ambulances", updatedAmbulances);
    setEmergencyCalls(updatedCalls);
    setAmbulances(updatedAmbulances);
    showAlertMessage("Emergency call completed successfully!", "success");
  };

  const handleDeleteAmbulance = (id) => {
    if (window.confirm("Are you sure you want to delete this ambulance?")) {
      const updatedAmbulances = ambulances.filter(amb => amb.id !== id);
      hospitalStorage.saveData("ambulances", updatedAmbulances);
      setAmbulances(updatedAmbulances);
      showAlertMessage("Ambulance deleted successfully!", "success");
    }
  };

  const handleUpdateAmbulance = (e) => {
    e.preventDefault();
    const updatedAmbulances = ambulances.map(amb => 
      amb.id === editingAmbulance.id ? editingAmbulance : amb
    );
    hospitalStorage.saveData("ambulances", updatedAmbulances);
    setAmbulances(updatedAmbulances);
    setEditingAmbulance(null);
    showAlertMessage("Ambulance updated successfully!", "success");
  };

  const showAlertMessage = (message, type) => {
    setShowAlert({ show: true, message, type });
    setTimeout(() => setShowAlert({ show: false, message: "", type: "" }), 4000);
  };

  const handleDeleteCall = (callId) => {
    if (window.confirm("Are you sure you want to delete this emergency call?")) {
      const updatedCalls = emergencyCalls.filter(call => call.id !== callId);
      hospitalStorage.saveData("emergencyCalls", updatedCalls);
      setEmergencyCalls(updatedCalls);
      showAlertMessage("Emergency call deleted successfully!", "success");
    }
  };

  const getStats = () => {
    const available = ambulances.filter(amb => amb.status === "Available").length;
    const busy = ambulances.filter(amb => amb.status === "En Route").length;
    const waiting = emergencyCalls.filter(call => call.status === "Waiting" || call.status === "Waiting (Preempted)").length;
    const critical = emergencyCalls.filter(call => call.severity === "Critical" && call.status !== "Completed").length;

    return { total: ambulances.length, available, busy, waiting, critical };
  };

  const stats = getStats();

  return (
    <div className="ambulance-container">
      {showAlert.show && (
        <div className={`alert alert-${showAlert.type} alert-modern`} role="alert">
          {showAlert.message}
        </div>
      )}

      <div className="ambulance-header">
        <button className="btn btn-dark back-button" onClick={onBack}>
          ← Back to Dashboard
        </button>
        <h2 className="mb-0">
          🚑 Emergency Ambulance Dispatch System
        </h2>
        <div className="stats-container d-flex gap-3">
          <div className="stat-card stat-total">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Fleet</div>
          </div>
          <div className="stat-card stat-available">
            <div className="stat-value">{stats.available}</div>
            <div className="stat-label">Available</div>
          </div>
          <div className="stat-card stat-busy">
            <div className="stat-value">{stats.busy}</div>
            <div className="stat-label">En Route</div>
          </div>
          <div className="stat-card stat-waiting">
            <div className="stat-value">{stats.waiting}</div>
            <div className="stat-label">Waiting Calls</div>
          </div>
          <div className="stat-card stat-critical">
            <div className="stat-value">{stats.critical}</div>
            <div className="stat-label">Critical</div>
          </div>
        </div>
      </div>

      <div className="action-buttons my-4">
        <button className="btn btn-gradient" onClick={() => setShowAddAmbulance(!showAddAmbulance)}>
          🚑 Add New Ambulance
        </button>
        <button className="btn btn-emergency" onClick={() => setShowEmergencyCall(!showEmergencyCall)}>
          🆘 Emergency Call
        </button>
      </div>

      {/* Add Ambulance Form */}
      {showAddAmbulance && (
        <div className="form-card mb-4">
          <h4>Add New Ambulance</h4>
          <form onSubmit={handleAddAmbulance}>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label>Vehicle Number *</label>
                <input
                  type="text"
                  className="form-control form-control-modern"
                  value={newAmbulance.vehicleNumber}
                  onChange={(e) => setNewAmbulance({...newAmbulance, vehicleNumber: e.target.value})}
                  placeholder="e.g., AMB-101"
                  required
                />
              </div>
              <div className="col-md-6 mb-3">
                <label>Driver Name *</label>
                <input
                  type="text"
                  className="form-control form-control-modern"
                  value={newAmbulance.driverName}
                  onChange={(e) => setNewAmbulance({...newAmbulance, driverName: e.target.value})}
                  placeholder="Driver's full name"
                  required
                />
              </div>
              <div className="col-md-6 mb-3">
                <label>Paramedic Name</label>
                <input
                  type="text"
                  className="form-control form-control-modern"
                  value={newAmbulance.paramedic}
                  onChange={(e) => setNewAmbulance({...newAmbulance, paramedic: e.target.value})}
                  placeholder="Paramedic's full name"
                />
              </div>
            </div>
            <div className="d-flex gap-2">
              <button type="submit" className="btn btn-success">Add Ambulance</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddAmbulance(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Emergency Call Form */}
      {showEmergencyCall && (
        <div className="emergency-form-card mb-4">
          <h4 className="text-danger">🆘 New Emergency Call</h4>
          <form onSubmit={handleEmergencyCall}>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label>Patient Name *</label>
                <input
                  type="text"
                  className="form-control form-control-modern"
                  value={newCall.patientName}
                  onChange={(e) => setNewCall({...newCall, patientName: e.target.value})}
                  placeholder="Patient's full name"
                  required
                />
              </div>
              <div className="col-md-6 mb-3">
                <label>Contact Number *</label>
                <input
                  type="tel"
                  className="form-control form-control-modern"
                  value={newCall.contactNumber}
                  onChange={(e) => setNewCall({...newCall, contactNumber: e.target.value})}
                  placeholder="Phone number"
                  required
                />
              </div>
              <div className="col-md-8 mb-3">
                <label>Location *</label>
                <input
                  type="text"
                  className="form-control form-control-modern"
                  value={newCall.location}
                  onChange={(e) => setNewCall({...newCall, location: e.target.value})}
                  placeholder="Exact location/address"
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label>Distance (km)</label>
                <input
                  type="number"
                  className="form-control form-control-modern"
                  value={newCall.estimatedDistance}
                  onChange={(e) => setNewCall({...newCall, estimatedDistance: e.target.value})}
                  placeholder="Approx distance"
                />
              </div>
              <div className="col-md-4 mb-3">
                <label>Severity Level *</label>
                <select
                  className="form-select form-select-modern"
                  value={newCall.severity}
                  onChange={(e) => setNewCall({...newCall, severity: e.target.value})}
                >
                  <option>Critical</option>
                  <option>Serious</option>
                  <option>Moderate</option>
                  <option>Minor</option>
                </select>
              </div>
              <div className="col-md-8 mb-3">
                <label>Description</label>
                <textarea
                  className="form-control form-control-modern"
                  value={newCall.description}
                  onChange={(e) => setNewCall({...newCall, description: e.target.value})}
                  placeholder="Brief description of emergency"
                  rows="2"
                />
              </div>
            </div>
            <div className="d-flex gap-2">
              <button type="submit" className="btn btn-danger btn-lg">🚨 Dispatch Ambulance</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowEmergencyCall(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Ambulance Fleet */}
      <div className="ambulance-fleet mb-4">
        <h3>🚑 Ambulance Fleet</h3>
        <div className="row">
          {ambulances.map((ambulance) => (
            <div key={ambulance.id} className="col-md-6 col-lg-4 mb-3">
              <div className={`ambulance-card status-${(ambulance.status || 'available').toLowerCase().replace(/ /g, "-")}`}>
                <div className="ambulance-icon">🚑</div>
                <h5>{ambulance.vehicleNumber}</h5>
                <div className={`status-badge badge-${(ambulance.status || 'available').toLowerCase().replace(/ /g, "-")}`}>
                  {ambulance.status || 'Available'}
                </div>
                <div className="ambulance-details mt-3">
                  <p><strong>Driver:</strong> {ambulance.driverName}</p>
                  {ambulance.paramedic && <p><strong>Paramedic:</strong> {ambulance.paramedic}</p>}
                  <p><strong>Location:</strong> {ambulance.currentLocation || ambulance.location}</p>
                </div>
                <div className="action-buttons mt-3">
                  <button className="btn btn-sm btn-primary" onClick={() => setEditingAmbulance(ambulance)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDeleteAmbulance(ambulance.id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Emergency Calls Queue */}
      <div className="calls-queue">
        <h3>📞 Emergency Calls Queue (Priority Scheduling)</h3>
        <div className="queue-info mb-3">
          <span className="info-badge">Algorithm: Priority Scheduling with Preemption</span>
          <span className="info-badge">Sorting: Critical → Serious → Moderate → Minor</span>
        </div>
        <div className="calls-list">
          {emergencyCalls
            .filter(call => call.status !== "Completed")
            .sort((a, b) => {
              const priority = { "Critical": 1, "Serious": 2, "Moderate": 3, "Minor": 4 };
              return priority[a.severity] - priority[b.severity];
            })
            .map((call, index) => (
              <div key={call.id} className={`call-card severity-${(call.severity || 'moderate').toLowerCase()}`}>
                <div className="call-priority">#{index + 1}</div>
                <div className="call-info">
                  <h5>{call.patientName}</h5>
                  <div className={`severity-badge severity-${(call.severity || 'moderate').toLowerCase()}`}>
                    {call.severity}
                  </div>
                  <p><strong>Location:</strong> {call.location}</p>
                  <p><strong>Contact:</strong> {call.contactNumber}</p>
                  {call.description && <p><strong>Description:</strong> {call.description}</p>}
                  {call.estimatedDistance && <p><strong>Distance:</strong> {call.estimatedDistance} km</p>}
                  <p><strong>Status:</strong> <span className={`status-text status-${(call.status || 'waiting').toLowerCase().replace(/ /g, "-")}`}>{call.status}</span></p>
                  {call.assignedAmbulance && <p><strong>Ambulance:</strong> {call.assignedAmbulance}</p>}
                  <p className="timestamp">Called at: {new Date(call.timestamp).toLocaleString()}</p>
                </div>
                <div className="d-flex gap-2 mt-2">
                  {call.status === "Dispatched" || call.status === "Dispatched (Preempted)" ? (
                    <button className="btn btn-success btn-sm" onClick={() => handleCompleteCall(call.id)}>
                      Complete Call
                    </button>
                  ) : null}
                  <button className="btn btn-danger btn-sm" onClick={() => handleDeleteCall(call.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Edit Ambulance Modal */}
      {editingAmbulance && (
        <div className="modal-overlay" onClick={() => setEditingAmbulance(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h4>Edit Ambulance</h4>
            <form onSubmit={handleUpdateAmbulance}>
              <div className="mb-3">
                <label>Status</label>
                <select
                  className="form-select form-select-modern"
                  value={editingAmbulance.status}
                  onChange={(e) => setEditingAmbulance({...editingAmbulance, status: e.target.value})}
                >
                  <option>Available</option>
                  <option>En Route</option>
                  <option>Under Maintenance</option>
                  <option>Off Duty</option>
                </select>
              </div>
              <div className="mb-3">
                <label>Driver Name</label>
                <input
                  type="text"
                  className="form-control form-control-modern"
                  value={editingAmbulance.driverName}
                  onChange={(e) => setEditingAmbulance({...editingAmbulance, driverName: e.target.value})}
                />
              </div>
              <div className="mb-3">
                <label>Paramedic</label>
                <input
                  type="text"
                  className="form-control form-control-modern"
                  value={editingAmbulance.paramedic}
                  onChange={(e) => setEditingAmbulance({...editingAmbulance, paramedic: e.target.value})}
                />
              </div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-primary">Update</button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingAmbulance(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Ambulance;
