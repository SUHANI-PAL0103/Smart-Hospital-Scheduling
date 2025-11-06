import React, { useState, useEffect } from "react";
import hospitalStorage from "../utils/dataStorage";
import "./Doctor-modern.css";

function Doctor({ onBack }) {
  const [doctors, setDoctors] = useState([]);
  const [newDoctor, setNewDoctor] = useState({ 
    name: "", 
    specialization: "", 
    qualification: "",
    availability: "available",
    phone: "",
    email: ""
  });
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [showAlert, setShowAlert] = useState({ show: false, message: "", type: "" });

  // Load doctors on component mount
  useEffect(() => {
    const savedDoctors = hospitalStorage.getData('doctors');
    setDoctors(savedDoctors);
  }, []);

  // Show alert message
  const showMessage = (message, type = "success") => {
    setShowAlert({ show: true, message, type });
    setTimeout(() => setShowAlert({ show: false, message: "", type: "" }), 3000);
  };

  // Add new doctor
  const handleAddDoctor = () => {
    if (!newDoctor.name || !newDoctor.specialization || !newDoctor.qualification) {
      showMessage("Please fill in all required fields", "danger");
      return;
    }

    const addedDoctor = hospitalStorage.addItem('doctors', newDoctor);
    setDoctors(hospitalStorage.getData('doctors'));
    setNewDoctor({ 
      name: "", 
      specialization: "", 
      qualification: "",
      availability: "available",
      phone: "",
      email: ""
    });
    showMessage(`Dr. ${addedDoctor.name} has been added successfully!`);
  };

  // Update doctor
  const handleUpdateDoctor = () => {
    if (!editingDoctor.name || !editingDoctor.specialization || !editingDoctor.qualification) {
      showMessage("Please fill in all required fields", "danger");
      return;
    }

    hospitalStorage.updateItem('doctors', editingDoctor.id, editingDoctor);
    setDoctors(hospitalStorage.getData('doctors'));
    setEditingDoctor(null);
    showMessage(`Dr. ${editingDoctor.name} has been updated successfully!`);
  };

  // Delete doctor
  const handleDeleteDoctor = (id, name) => {
    if (window.confirm(`Are you sure you want to remove Dr. ${name}?`)) {
      hospitalStorage.deleteItem('doctors', id);
      setDoctors(hospitalStorage.getData('doctors'));
      showMessage(`Dr. ${name} has been removed successfully!`);
    }
  };

  // Update availability
  const handleAvailabilityChange = (id, newAvailability) => {
    hospitalStorage.updateItem('doctors', id, { availability: newAvailability });
    setDoctors(hospitalStorage.getData('doctors'));
    showMessage("Availability status updated successfully!");
  };

  // Get availability badge variant and text
  const getAvailabilityBadge = (availability) => {
    switch (availability) {
      case 'available':
        return { variant: 'success', text: '✅ Available', icon: '🟢' };
      case 'busy':
        return { variant: 'warning', text: '⏳ Busy', icon: '🟡' };
      case 'on-leave':
        return { variant: 'danger', text: '🚫 On Leave', icon: '🔴' };
      default:
        return { variant: 'secondary', text: '❓ Unknown', icon: '⚪' };
    }
  };

  // Get availability count
  const getAvailabilityStats = () => {
    const available = doctors.filter(d => d.availability === 'available').length;
    const busy = doctors.filter(d => d.availability === 'busy').length;
    const onLeave = doctors.filter(d => d.availability === 'on-leave').length;
    return { available, busy, onLeave, total: doctors.length };
  };

  const stats = getAvailabilityStats();

  return (
    <div className="doctor-container">
      {/* Header */}
      <div className="doctor-header">
        <div>
          <button className="back-button" onClick={onBack}>
            ⬅ Back to Dashboard
          </button>
          <h1 className="doctor-title">
            <span className="icon">👨‍⚕️</span>
            Doctor Management
          </h1>
        </div>
        <div>
          <div className="stats-container">
            <div className="stat-badge available">🟢 Available: {stats.available}</div>
            <div className="stat-badge busy">🟡 Busy: {stats.busy}</div>
            <div className="stat-badge on-leave">🔴 On Leave: {stats.onLeave}</div>
          </div>
          <div className="total-doctors">Total Doctors: {stats.total}</div>
        </div>
      </div>

      {/* Alert */}
      {showAlert.show && (
        <div className={`alert-message alert-${showAlert.type}`}>
          {showAlert.message}
        </div>
      )}

      {/* Add/Edit Doctor Form */}
      <div className="doctor-form-card">
        <div className="form-header">
          <span>➕</span>
            {editingDoctor ? 'Edit Doctor' : 'Add New Doctor'}
        </div>
        <form>
          <div className="row">
            <div className="col-md-6">
              <div className="form-group">
                <label className="form-label">Doctor Name *</label>
                <input
                    type="text"
                    className="form-control"
                    value={editingDoctor ? editingDoctor.name : newDoctor.name}
                    onChange={(e) => editingDoctor 
                      ? setEditingDoctor({ ...editingDoctor, name: e.target.value })
                      : setNewDoctor({ ...newDoctor, name: e.target.value })
                    }
                    placeholder="Enter doctor's full name"
                  />
              </div>
            </div>
            <div className="col-md-6">
              <div className="form-group">
                <label className="form-label">Specialization *</label>
                <input
                    type="text"
                    className="form-control"
                    value={editingDoctor ? editingDoctor.specialization : newDoctor.specialization}
                    onChange={(e) => editingDoctor 
                      ? setEditingDoctor({ ...editingDoctor, specialization: e.target.value })
                      : setNewDoctor({ ...newDoctor, specialization: e.target.value })
                    }
                    placeholder="e.g., Cardiology, Neurology"
                  />
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-md-6">
              <div className="form-group">
                <label className="form-label">Qualification *</label>
                <input
                    type="text"
                    className="form-control"
                    value={editingDoctor ? editingDoctor.qualification : newDoctor.qualification}
                    onChange={(e) => editingDoctor 
                      ? setEditingDoctor({ ...editingDoctor, qualification: e.target.value })
                      : setNewDoctor({ ...newDoctor, qualification: e.target.value })
                    }
                    placeholder="e.g., MBBS, MD, MS"
                  />
              </div>
            </div>
            <div className="col-md-6">
              <div className="form-group">
                <label className="form-label">Availability Status</label>
                <select
                    className="form-select"
                    value={editingDoctor ? editingDoctor.availability : newDoctor.availability}
                    onChange={(e) => editingDoctor 
                      ? setEditingDoctor({ ...editingDoctor, availability: e.target.value })
                      : setNewDoctor({ ...newDoctor, availability: e.target.value })
                    }
                  >
                    <option value="available">✅ Available</option>
                    <option value="busy">⏳ Busy</option>
                    <option value="on-leave">🚫 On Leave</option>
                </select>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-md-6">
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                    type="tel"
                    className="form-control"
                    value={editingDoctor ? editingDoctor.phone : newDoctor.phone}
                    onChange={(e) => editingDoctor 
                      ? setEditingDoctor({ ...editingDoctor, phone: e.target.value })
                      : setNewDoctor({ ...newDoctor, phone: e.target.value })
                    }
                    placeholder="Enter phone number"
                  />
              </div>
            </div>
            <div className="col-md-6">
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                    type="email"
                    className="form-control"
                    value={editingDoctor ? editingDoctor.email : newDoctor.email}
                    onChange={(e) => editingDoctor 
                      ? setEditingDoctor({ ...editingDoctor, email: e.target.value })
                      : setNewDoctor({ ...newDoctor, email: e.target.value })
                    }
                    placeholder="Enter email address"
                  />
              </div>
            </div>
          </div>

          <div className="btn-group">
              {editingDoctor ? (
                <>
                  <button className="btn btn-success" onClick={handleUpdateDoctor} type="button">
                    <span>✏️</span> Update Doctor
                  </button>
                  <button className="btn btn-secondary" onClick={() => setEditingDoctor(null)} type="button">
                    Cancel
                  </button>
                </>
              ) : (
                <button className="btn btn-primary" onClick={handleAddDoctor} type="button">
                  <span>➕</span> Add Doctor
                </button>
              )}
            </div>
        </form>
      </div>

      {/* Doctor List */}
      <div className="doctors-grid">
        {doctors.map((doc) => {
          const badge = getAvailabilityBadge(doc.availability);
          return (
            <div key={doc.id} className="doctor-card">
              <div className="doctor-card-header">
                <h3 className="doctor-name">
                  <span className="icon">👨‍⚕️</span>
                      {doc.name}
                </h3>
                <div className={`availability-badge ${doc.availability}`}>
                      {badge.text}
                </div>
              </div>
                  
              <div className="doctor-details">
                <div className="doctor-detail">
                      <strong>Specialization:</strong> {doc.specialization}
                </div>
                <div className="doctor-detail">
                      <strong>Qualification:</strong> {doc.qualification}
                </div>
                    {doc.phone && (
                  <div className="doctor-detail">
                        <strong>Phone:</strong> {doc.phone}
                  </div>
                    )}
                    {doc.email && (
                  <div className="doctor-detail">
                        <strong>Email:</strong> {doc.email}
                  </div>
                    )}
              </div>

              <div className="availability-update">
                <label className="availability-label">Update Availability</label>
                <select
                      className="form-select"
                      value={doc.availability}
                      onChange={(e) => handleAvailabilityChange(doc.id, e.target.value)}
                    >
                      <option value="available">✅ Available</option>
                      <option value="busy">⏳ Busy</option>
                      <option value="on-leave">🚫 On Leave</option>
                </select>
              </div>

              <div className="card-actions">
                <button 
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => setEditingDoctor(doc)}
                    >
                  <span>✏️</span> Edit
                </button>
                <button 
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => handleDeleteDoctor(doc.id, doc.name)}
                    >
                  <span>🗑️</span> Remove
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {doctors.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">👨‍⚕️</div>
          <h4>No Doctors Added Yet</h4>
          <p>Add your first doctor using the form above to get started.</p>
        </div>
      )}
    </div>
  );
}

export default Doctor;