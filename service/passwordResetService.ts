import { auth } from "@/config/firebase";
import { ResponseType } from "@/types";
import { sendPasswordResetEmail } from "firebase/auth";

// Sends the Firebase "reset your password" email.
export const sendPasswordReset = async (email: string): Promise<ResponseType> => {
    try {
        await sendPasswordResetEmail(auth, email.trim());
        return { success: true };
    } catch (error: any) {
        const code: string = error?.code || "";
        let msg: string = error?.message || "Something went wrong";

        if (code === "auth/invalid-email") {
            msg = "Invalid Email Address :(";
        } else if (code === "auth/user-not-found") {
            msg = "No account found with this email";
        } else if (code === "auth/too-many-requests") {
            msg = "Too many attempts. Please try again later";
        } else if (code === "auth/network-request-failed") {
            msg = "No internet connection";
        }

        return { success: false, msg };
    }
};