import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./Pages/Dashboard/Dashboard";
import { createTheme } from '@mui/material/styles';
import HomePage from "./Pages/Home/Home";
import Login from "./Pages/Login/Login";
import { UserProvider } from "./Contexts/UserProvider";
import Register from "./Pages/Register/Register";
//import Category from './Components/category/category';

function App() {
  const demoTheme = createTheme({
    cssVariables: {
      colorSchemeSelector: 'data-toolpad-color-scheme',
    },
    colorSchemes: { light: true, dark: false },
    breakpoints: {
      values: {
        xs: 0,
        sm: 600,
        md: 600,
        lg: 1200,
        xl: 1536,
      },
    },
  });
  return (
    <div className="App">
      <BrowserRouter>
        <UserProvider>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/px-admin/*" element={<Dashboard />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/company" element={<Navigate to="/px-admin/company/about" replace />} />
            <Route path="/about" element={<Navigate to="/px-admin/company/about" replace />} />
            <Route path="/partners" element={<Navigate to="/px-admin/company/partners" replace />} />
            <Route path="/contact" element={<Navigate to="/px-admin/company/contact-us" replace />} />
            {/* <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/resetPassword/:token" element={<PasswordReset />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/cookie-policy" element={<CookiePolicy />} />
          <Route path="/terms-and-conditions" element={<TermsConditions />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/*" element={<NotFound />} /> */}
          </Routes>
        </UserProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
