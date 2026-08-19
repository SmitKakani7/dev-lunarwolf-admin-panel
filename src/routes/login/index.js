"use client";

import React, { useState, useEffect } from "react";
import styles from "./login.module.scss";
import Input from "@/components/input";
import { useAuth } from "@/hooks/useAuth";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

const LoginImage = "/assets/logo/logo.png";
const EmailIcon = "/assets/icons/email.svg";
const LockIcon = "/assets/icons/lock.svg";
const EyeOpenIcon = "/assets/icons/Eye.svg";
const EyeCloseIcon = "/assets/icons/lockeye.svg";
const grid = "/assets/icons/grid.svg";

export default function Login() {
  const { login, loading } = useAuth();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  // Load saved credentials on component mount
  useEffect(() => {
    const rememberMe = localStorage.getItem("rememberMe") === "true";
    if (rememberMe) {
      const savedEmail = localStorage.getItem("savedEmail");
      const savedPassword = localStorage.getItem("savedPassword");

      if (savedEmail && savedPassword) {
        setFormData({
          email: savedEmail,
          password: savedPassword,
          rememberMe: true,
        });
      }
    }
  }, []);

  const validateForm = () => {
    const newErrors = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!formData.email.trim()) {
      newErrors.email = "Please enter a valid email";
    } else if (
      !emailRegex.test(formData.email) ||
      formData.email.includes("..") ||
      formData.email.includes("-.")
    ) {
      newErrors.email = "Please enter a valid email";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    let processedValue;

    if (type === "checkbox") {
      processedValue = checked;
    } else {
      processedValue = value.replace(/^\s+/, "");
      if (name === "email") {
        processedValue = processedValue.toLowerCase();
      }
    }

    setFormData((prev) => ({
      ...prev,
      [name]: processedValue,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!validateForm()) return;

    await login(
      { email: formData.email, password: formData.password },
      { rememberMe: formData.rememberMe }
    );
  };

  const handleKeyDown = (e) => {
    if (
      e.key === "Enter" &&
      (e.target.type === "email" ||
        e.target.type === "password" ||
        e.target.type === "text") &&
      !loading
    ) {
      handleSubmit(e);
    }
  };
  return (
    <div className={styles.loginpageWrapper}>
      <div className={styles.loginbox}>
        <form
          onSubmit={handleSubmit}
          onKeyDown={handleKeyDown}
          className={styles.box}
        >
          <div className={styles.topColorBand}>
            <img src={grid} className={styles.gridImage} alt="" />
            <Image src={LoginImage} width={250} height={100} alt="Logo" style={{ position: 'relative', zIndex: 1 }} />
          </div>
          <div className={styles.contnet}>
            <h1>Administrator Login</h1>
          </div>
          <div className={styles.bottomSpacing}>
            <Input
              name="email"
              type="text"
              label="Email"
              placeholder="Enter your email address"
              icon={EmailIcon}
              value={formData.email}
              onChange={handleChange}
              error={errors.email}
              maxLength={100}
            />
          </div>
          <div className={styles.bottomSpacing}>
            <div className={styles.passwordInputWrapper}>
              <Input
                name="password"
                type={showPassword ? "text" : "password"}
                label="Password"
                placeholder="Enter your password"
                icon={LockIcon}
                value={formData.password}
                onChange={handleChange}
                error={errors.password}
                className={styles.passwordInput}
                maxLength={50}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={styles.eyeButton}
              >
                {showPassword ? (
                  <Image
                    src={EyeOpenIcon}
                    alt="Eye Open"
                    width={20}
                    height={20}
                  />
                ) : (
                  <Image
                    src={EyeCloseIcon}
                    alt="Eye Close"
                    width={20}
                    height={20}
                  />
                )}
              </button>
            </div>
          </div>
          <div className={styles.checkboxText}>
            <input
              type="checkbox"
              name="rememberMe"
              checked={formData.rememberMe}
              onChange={handleChange}
            />
            <label>Remember me</label>
          </div>
          <div className={styles.loginButton}>
            <button type="submit" disabled={loading}>
              <span>{loading ? "Logging in..." : "Log in"}</span>
              <ArrowRight size={18} color="#000000" strokeWidth={2.5} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
