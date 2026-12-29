## ⚡ ElectroPlanner

ElectroPlanner is a web-based information system **for automated electrical installation planning**.
The main purpose of the system is to simplify and automate the process of designing electrical layouts for rooms and buildings.
The platform allows users to create room plans, place electrical elements, and automatically generate orthogonal cable routing while taking into account walls, room geometry, and other objects. This significantly reduces manual work and improves planning accuracy.

**🚀 Main Features**

	•	Creation and editing of room plans
	•	Placement of electrical components
	•	Automatic orthogonal cable routing
	•	Consideration of room geometry and obstacles
	•	User-friendly and intuitive interface

**🛠 Technologies Used**

	•	Frontend: Vue.js
	•	Backend: Spring Boot (Java)
	•	Database: PostgreSQL

## 🐳 Run with Docker

Start the whole site (database, backend, frontend) with one command from the repository root:

```bash
docker compose up --build
```

Then open http://localhost:3000 in a browser. The backend API is available through the same address at http://localhost:3000/api/.

Optional: copy `.env.example` to `.env` and set your own values before the first start.

## 📄 Project Documentation

📘 Report (Explanatory Note): 
  [report](ПЗБП_ІСТ_КПІ_2025.pdf)
  
📊 Graphical Materials: 
  [graphical](ГМБП_ІСТ_КПІ_2025.pdf)
