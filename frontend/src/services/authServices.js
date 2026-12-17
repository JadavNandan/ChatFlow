
import bcrypt from "bcryptjs";
import { addRecord, getRecord, getRecordsByIndex } from "../database/dbOperations.js";

const SESSION_KEY = "chatflow_current_user";

// Remove sensitive fields before returning user data
const sanitizeUser = (user) => {
    if (!user) return null;

    // { passwordHash, ...safeUser }
    const { ...safeUser } = user;

    return safeUser;
};

// REGISTER
export const registerUser = async ({ fullName, username, email, password }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    if (!fullName.trim() || !normalizedUsername || !normalizedEmail || !password) {
        throw new Error("All fields are required");
    }

    if (password.length < 8) {
        throw new Error("Password must contain at least 8 characters");
    }

    // Check duplicate email
    const existingEmail = await getRecordsByIndex({ storeName: "users", indexName: "email", value: normalizedEmail });

    if (existingEmail.length) {
        throw new Error("Email is already registered");
    }

    // Check duplicate username
    const existingUsername = await getRecordsByIndex({ storeName: "users", indexName: "username", value: normalizedUsername });

    if (existingUsername.length) {
        throw new Error("Username is already taken");
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = {
        id: crypto.randomUUID(),
        fullName: fullName.trim(),
        username: normalizedUsername,
        email: normalizedEmail,
        passwordHash,
        createdAt: new Date().toISOString()
    };

    await addRecord({ storeName: "users", data: newUser });

    // Automatically log in after registration
    localStorage.setItem(SESSION_KEY, newUser.id);

    return sanitizeUser(newUser);
};

// LOGIN
export const loginUser = async ({ email, password }) => {
    const normalizedEmail = email.trim().toLowerCase();

    const users = await getRecordsByIndex({ storeName: "users", indexName: "email", value: normalizedEmail });

    const user = users[0];

    if (!user) {
        throw new Error("Invalid email or password");
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
        throw new Error("Invalid email or password");
    }

    localStorage.setItem(SESSION_KEY, user.id);

    return sanitizeUser(user);
};

// GET CURRENT LOGGED-IN USER
export const getCurrentUser = async () => {
    const userId = localStorage.getItem(SESSION_KEY);

    if (!userId) {
        return null;
    }

    const user = await getRecord({ storeName: "users", id: userId });

    if (!user) {
        localStorage.removeItem(SESSION_KEY);
        return null;
    }

    return sanitizeUser(user);
};

// LOGOUT
export const logoutUser = () => {
    localStorage.removeItem(SESSION_KEY);
};
