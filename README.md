# 🛋️ Deco Nest - Premium Furniture AR Store

![Deco Nest Banner](public/WhatsApp%20Image%202026-04-27%20at%208.48.41%20PM.jpeg)

[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://javascript.info/)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/Guide/HTML/HTML5)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)

Deco Nest is a state-of-the-art, full-stack e-commerce platform designed for high-end furniture enthusiasts. It combines a premium aesthetic—characterized by a minimalist black, white, and gold design system—with an innovative **Augmented Reality (AR) Preview** system to revolutionize the furniture shopping experience.

---

## ✨ Key Features

- **🏆 Premium UI/UX:** A cinematic experience featuring glassmorphism, modern typography (Poppins/Inter), and immersive video backgrounds.
- **👓 AR Visual Preview:** Visualize furniture in your own space using our custom camera overlay system. Scale, rotate, and position items in your room in real-time.
- **🤖 AI Design Assistant:** Specialized section for AI-driven interior design inspiration.
- **🔐 Secure Authentication:** Robust user registration and login system powered by JWT and bcrypt.
- **🛡️ Role-Based Access:** 
    - **Customer:** Browse, wishlist, and purchase furniture.
    - **Admin:** Manage products, users, and orders through a dedicated control panel.
    - **Delivery Partner:** Specialized hub for logistics and order dispatch management.
- **🛒 E-Commerce Core:** Seamless cart management, wishlist functionality, and a streamlined checkout process.
- **💬 Real-time Support:** Integrated customer support chat for instant assistance.

---

## 🚀 Tech Stack

### Frontend
- **HTML5 & CSS3:** Vanilla implementation with custom design tokens.
- **JavaScript:** ES6+ for dynamic interactions and API communication.
- **Aesthetics:** Glassmorphism, CSS Animations, and Responsive Layouts.

### Backend
- **Node.js & Express:** Scalable server architecture.
- **Authentication:** JWT (JSON Web Tokens) for session management.
- **Security:** bcryptjs for password hashing.
- **File Handling:** Multer for product image uploads.

---

## 🛠️ Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/deco-nest.git
   cd deco-nest
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment Variables:**
   Create a `.env` file in the root directory (if applicable) or ensure the configuration in `server.js` matches your local environment.

4. **Run the application:**
   ```bash
   # Development mode with nodemon
   npm run dev

   # Production mode
   npm start
   ```

5. **Access the store:**
   Open your browser and navigate to `http://localhost:3000`.

---

## 📂 Project Structure

```text
├── data/               # Local JSON storage for products/users
├── middleware/         # Auth and logging middlewares
├── public/             # Frontend assets (HTML, CSS, JS, Media)
│   ├── css/            # Style definitions
│   ├── js/             # Frontend logic
│   └── index.html      # Landing page
├── routes/             # Express API routes
├── server.js           # Entry point
└── vercel.json         # Deployment configuration
```

---

## 📸 Screenshots & Demo

*(Add your screenshots here to showcase the premium UI)*

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<p align="center">Made with ❤️ for the future of Interior Design</p>
