
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import MailOutlinedIcon from "@mui/icons-material/MailOutlined";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import {
    Alert,
    Button,
    CircularProgress,
    IconButton,
    InputAdornment,
    Snackbar,
    TextField
} from "@mui/material";
import { Formik } from "formik";
import { Moon, Sun } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import * as Yup from "yup";
import { getCurrentUser, loginUser, logoutUser, registerUser } from "../../services/authServices.js";
import Dashboard from "../dashboard/Dashboard";
import "./Auth.css";

const THEME_STORAGE_KEY = "chatflow-theme";

const getInitialTheme = () => {
    if (typeof window === "undefined") return "light";
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const loginSchema = Yup.object({
    email: Yup.string().trim().email("Enter a valid email").required("Email is required"),
    password: Yup.string().min(8, "Password must be at least 8 characters").required("Password is required")
});

const registerSchema = Yup.object({
    fullName: Yup.string().trim().min(2, "Full name is too short").required("Full name is required"),
    username: Yup.string()
        .trim()
        .matches(/^[a-zA-Z0-9._-]{3,20}$/, "3–20 chars: letters, numbers, . _ -")
        .required("Username is required"),
    email: Yup.string().trim().email("Enter a valid email").required("Email is required"),
    password: Yup.string().min(8, "Password must be at least 8 characters").required("Password is required")
});

const emptyValues = {
    fullName: "",
    username: "",
    email: "",
    password: ""
};

const fieldSx = {
    "& .MuiFilledInput-root": {
        borderRadius: "12px",
        backgroundColor: "var(--cf-surface-muted)",
        border: "1px solid var(--cf-border)",
        fontFamily: "var(--cf-font)",
        color: "var(--cf-text)",
        overflow: "hidden",
        "&:hover": {
            backgroundColor: "var(--cf-hover)",
            borderColor: "var(--cf-border-strong)"
        },
        "&.Mui-focused": {
            backgroundColor: "var(--cf-surface-muted)",
            borderColor: "var(--cf-accent)"
        },
        "&.Mui-error": {
            borderColor: "var(--cf-error-text)"
        },
        "&:before, &:after": {
            display: "none"
        },
        "& .MuiFilledInput-input": {
            paddingTop: "22px",
            paddingBottom: "10px"
        }
    },
    "& .MuiInputLabel-root": {
        fontFamily: "var(--cf-font)",
        color: "var(--cf-text-muted)",
        "&.Mui-focused": {
            color: "var(--cf-accent)"
        },
        "&.Mui-error": {
            color: "var(--cf-error-text)"
        }
    },
    "& .MuiFormHelperText-root": {
        fontFamily: "var(--cf-font)",
        marginLeft: "4px"
    },
    "& .MuiInputAdornment-root": {
        color: "var(--cf-text-muted)",
        marginTop: "12px !important"
    }
};

function AuthTest() {
    const [isRegister, setIsRegister] = useState(false);
    const [user, setUser] = useState(null);
    const [sessionLoading, setSessionLoading] = useState(true);
    const [feedback, setFeedback] = useState({ open: false, severity: "success", message: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [theme, setTheme] = useState(getInitialTheme);

    const validationSchema = useMemo(() => (isRegister ? registerSchema : loginSchema), [isRegister]);

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        document.body.setAttribute("data-theme", theme);
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }, [theme]);

    useEffect(() => {
        const restoreSession = async () => {
            try {
                const currentUser = await getCurrentUser();
                setUser(currentUser);
            } catch (error) {
                console.error("Session restoration failed:", error);
            } finally {
                setSessionLoading(false);
            }
        };

        restoreSession();
    }, []);

    const showFeedback = ({ severity, message }) => {
        setFeedback({ open: true, severity, message });
    };

    const handleLogout = () => {
        logoutUser();
        setUser(null);
        showFeedback({ severity: "success", message: "Logged out successfully!" });
    };

    const handleSubmit = async (values, { setSubmitting, resetForm }) => {
        try {
            let loggedInUser;

            if (isRegister) {
                loggedInUser = await registerUser(values);
                showFeedback({ severity: "success", message: "Registration successful! Welcome to ChatFlow." });
            } else {
                loggedInUser = await loginUser({ email: values.email, password: values.password });
                showFeedback({ severity: "success", message: "Login successful!" });
            }

            setUser(loggedInUser);
            resetForm();
        } catch (error) {
            showFeedback({ severity: "error", message: error.message || "Something went wrong" });
        } finally {
            setSubmitting(false);
        }
    };

    if (sessionLoading) {
        return (
            <div className="auth-page" data-theme={theme}>
                <CircularProgress sx={{ color: "var(--cf-accent)" }} />
            </div>
        );
    }

    if (user) return <Dashboard user={user} onLogout={handleLogout} />;

    return (
        <div className="auth-page" data-theme={theme}>
            <IconButton
                className="auth-theme-toggle"
                onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                sx={{
                    color: "var(--cf-text-muted)",
                    backgroundColor: "var(--cf-surface)",
                    border: "1px solid var(--cf-border)",
                    "&:hover": { backgroundColor: "var(--cf-hover)", color: "var(--cf-accent)" }
                }}
            >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>

            <div className="auth-card">
                <div className="auth-brand">
                    <div className="auth-brand-mark">C</div>
                    <div>
                        <h1>ChatFlow</h1>
                        <p>Modern messaging for your team</p>
                    </div>
                </div>

                <div className="auth-title">
                    <h2>{isRegister ? "Create account" : "Welcome back"}</h2>
                    <p>{isRegister ? "Set up your profile to start chatting in seconds." : "Sign in to continue your conversations."}</p>
                </div>

                <Formik
                    key={isRegister ? "register" : "login"}
                    initialValues={emptyValues}
                    validationSchema={validationSchema}
                    onSubmit={handleSubmit}
                >
                    {({ values, errors, touched, handleChange, handleBlur, handleSubmit: submitForm, isSubmitting }) => (
                        <form className="auth-form" onSubmit={submitForm} noValidate>
                            {isRegister && (
                                <>
                                    <TextField
                                        fullWidth
                                        variant="filled"
                                        name="fullName"
                                        label="Full name"
                                        value={values.fullName}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        error={touched.fullName && Boolean(errors.fullName)}
                                        helperText={touched.fullName && errors.fullName}
                                        sx={fieldSx}
                                        InputProps={{
                                            disableUnderline: true,
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <PersonOutlinedIcon fontSize="small" />
                                                </InputAdornment>
                                            )
                                        }}
                                    />
                                    <TextField
                                        fullWidth
                                        variant="filled"
                                        name="username"
                                        label="Username"
                                        value={values.username}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        error={touched.username && Boolean(errors.username)}
                                        helperText={touched.username && errors.username}
                                        sx={fieldSx}
                                        InputProps={{
                                            disableUnderline: true,
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <PersonOutlinedIcon fontSize="small" />
                                                </InputAdornment>
                                            )
                                        }}
                                    />
                                </>
                            )}

                            <TextField
                                fullWidth
                                variant="filled"
                                name="email"
                                type="email"
                                label="Email"
                                autoComplete="email"
                                value={values.email}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={touched.email && Boolean(errors.email)}
                                helperText={touched.email && errors.email}
                                sx={fieldSx}
                                InputProps={{
                                    disableUnderline: true,
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <MailOutlinedIcon fontSize="small" />
                                        </InputAdornment>
                                    )
                                }}
                            />

                            <TextField
                                fullWidth
                                variant="filled"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                label="Password"
                                autoComplete={isRegister ? "new-password" : "current-password"}
                                value={values.password}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={touched.password && Boolean(errors.password)}
                                helperText={touched.password && errors.password}
                                sx={fieldSx}
                                InputProps={{
                                    disableUnderline: true,
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <LockOutlinedIcon fontSize="small" />
                                        </InputAdornment>
                                    ),
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                aria-label={showPassword ? "Hide password" : "Show password"}
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                edge="end"
                                                size="small"
                                                sx={{ color: "var(--cf-text-muted)" }}
                                            >
                                                {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                                            </IconButton>
                                        </InputAdornment>
                                    )
                                }}
                            />

                            <Button
                                type="submit"
                                fullWidth
                                variant="contained"
                                disabled={isSubmitting}
                                className="auth-submit"
                                sx={{
                                    background: "linear-gradient(145deg, var(--cf-accent), var(--cf-accent-hover))",
                                    color: "#042f2e",
                                    fontFamily: "var(--cf-font)",
                                    "&:hover": {
                                        background: "linear-gradient(145deg, var(--cf-accent-hover), var(--cf-accent))"
                                    }
                                }}
                                startIcon={isSubmitting ? <CircularProgress size={16} sx={{ color: "#042f2e" }} /> : null}
                            >
                                {isSubmitting ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
                            </Button>
                        </form>
                    )}
                </Formik>

                <div className="auth-switch">
                    {isRegister ? "Already have an account?" : "New to ChatFlow?"}{" "}
                    <button
                        type="button"
                        onClick={() => {
                            setIsRegister((prev) => !prev);
                            setShowPassword(false);
                        }}
                    >
                        {isRegister ? "Sign in" : "Create an account"}
                    </button>
                </div>
            </div>

            <Snackbar
                open={feedback.open}
                autoHideDuration={4000}
                onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
                anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
            >
                <Alert
                    onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
                    severity={feedback.severity}
                    variant="filled"
                    sx={{
                        width: "100%",
                        fontFamily: "var(--cf-font)",
                        borderRadius: "12px",
                        ...(feedback.severity === "success"
                            ? { backgroundColor: "var(--cf-accent)", color: "#042f2e" }
                            : {})
                    }}
                >
                    {feedback.message}
                </Alert>
            </Snackbar>
        </div>
    );
}

export default AuthTest;
