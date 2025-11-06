import React, { useState } from "react";
import "./App.css";
import { Container, Row, Col, Card } from "react-bootstrap";
import { FaUserMd, FaProcedures, FaBed, FaVials, FaAmbulance } from "react-icons/fa";
import backgroundVideo from "./media/background.mp4";
import Beds from "./components/Beds";
import Doctor from "./components/Doctor"; 
import Patient from "./components/Patient";
import Test from "./components/Test";
import Ambulance from "./components/Ambulance";

function App() {
  const [activeModule, setActiveModule] = useState(null);

  return (
    <>
      {/* Background Video */}
      <video autoPlay loop muted playsInline className="background-video">
        <source src={backgroundVideo} type="video/mp4" />
      </video>

      <div className="app-container" style={{ position: "relative", zIndex: 0 }}>
        {/* Header */}
        <header className="text-white text-center py-4 shadow header-bar">
          <h1>🏥 Smart Hospital Scheduler</h1>
        </header>

        {/* Dashboard */}
        {!activeModule && (
          <Container className="mt-5">
            <Row className="g-4">
              {/* Doctors */}
              <Col md={4}>
                <Card
                  className="text-center shadow-lg glass-card border-0 h-100"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveModule("doctors")}
                >
                  <Card.Body>
                    <FaUserMd size={50} color="#0d6efd" />
                    <h5 className="mt-3">Doctors</h5>
                    <p>Manage and schedule doctors efficiently.</p>
                  </Card.Body>
                </Card>
              </Col>

              {/* Patients */}
              <Col md={4}>
                <Card
                  className="text-center shadow-lg glass-card border-0 h-100"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveModule("patients")}
                >
                  <Card.Body>
                    <FaProcedures size={50} color="#198754" />
                    <h5 className="mt-3">Patients</h5>
                    <p>Track patient details and appointments.</p>
                  </Card.Body>
                </Card>
              </Col>

              {/* Beds */}
              <Col md={4}>
                <Card
                  className="text-center shadow-lg glass-card border-0 h-100"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveModule("beds")}
                >
                  <Card.Body>
                    <FaBed size={50} color="#dc3545" />
                    <h5 className="mt-3">Beds</h5>
                    <p>Monitor bed availability in real-time.</p>
                  </Card.Body>
                </Card>
              </Col>

              {/* Tests */}
              <Col md={4}>
                <Card
                  className="text-center shadow-lg glass-card border-0 h-100"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveModule("tests")}
                >
                  <Card.Body>
                    <FaVials size={50} color="#ffc107" />
                    <h5 className="mt-3">Tests</h5>
                    <p>Manage lab tests and reports efficiently.</p>
                  </Card.Body>
                </Card>
              </Col>

              {/* Ambulance */}
              <Col md={4}>
                <Card
                  className="text-center shadow-lg glass-card border-0 h-100"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveModule("ambulance")}
                >
                  <Card.Body>
                    <FaAmbulance size={50} color="#fd7e14" />
                    <h5 className="mt-3">Ambulance</h5>
                    <p>Track ambulance status and assignments.</p>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </Container>
        )}

        {/* ✅ Module Rendering */}
        <div className="mt-5 px-4">
          {activeModule === "beds" && <Beds onBack={() => setActiveModule(null)} />}
          {activeModule === "doctors" && <Doctor onBack={() => setActiveModule(null)} />}
          {activeModule === "patients" && <Patient onBack={() => setActiveModule(null)} />}
          {activeModule === "tests" && <Test onBack={() => setActiveModule(null)} />}
          {activeModule === "ambulance" && <Ambulance onBack={() => setActiveModule(null)} />}
        </div>
      </div>
    </>
  );
}

export default App;
