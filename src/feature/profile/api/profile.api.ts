import {
    Timestamp,
    updateDoc,
    doc,
    getDoc,
    serverTimestamp,
    setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase/firestore";
import { profileSchema, updateProfileSchema } from "@/feature/profile/schema/profileSchema"
import type { Profile, ProfileUpdate } from "@/feature/profile/types/profile.types";
export async function getUserProfile(uid: string): Promise<Profile>{
     if(!uid.trim()){
        throw new Error("A valid uid is required to fetch the profile")
     }
     const userRef = doc(db, "users", uid);
     const snapshot = await getDoc(userRef);
     if(!snapshot.exists()){
      throw new Error("Admin not found");
     }
     const profileData = profileSchema.safeParse({
        uid: snapshot.id,
        ...snapshot.data()
     } as Profile);
     if(!profileData.success){
        throw new Error("Admin profile contains invalid data.");
     }
     return profileData.data
}

export interface PublicHostProfile {
    uid: string;
    fullName: string;
    joinedAt: Timestamp;
}

export async function getPublicHostProfile(
    uid: string,
): Promise<PublicHostProfile | null> {
    if (!uid.trim()) {
        throw new Error("A valid host ID is required.");
    }

    const snapshot = await getDoc(doc(db, "publicHostProfiles", uid));

    if (!snapshot.exists()) {
        return null;
    }

    const data = snapshot.data();

    if (
        typeof data.fullName !== "string" ||
        !data.fullName.trim() ||
        !(data.joinedAt instanceof Timestamp)
    ) {
        throw new Error("The host's public profile contains invalid data.");
    }

    return {
        uid: snapshot.id,
        fullName: data.fullName.trim(),
        joinedAt: data.joinedAt,
    };
}

export async function userUpdateProfile(uid: string, profileData: ProfileUpdate): Promise<void>{
    if(!uid.trim()){
        throw new Error("A valid uid is required to update the profile");
    }
    const validatedData = updateProfileSchema.safeParse(profileData);
    if(!validatedData.success){
        throw new Error("Invalid profile data provided for update.");
    }
    const userRef = doc(db, "users", uid);
    const snapshot = await getDoc(userRef);
    if(!snapshot.exists()){
        throw new Error("Admin profile not found for update");
    }
    const existingData = profileSchema.safeParse({
        uid: snapshot.id,
        ...snapshot.data()
    } as Profile);
    if(!existingData.success){
     throw new Error("Existing admin profile contains invalid data.")
    }
    const updatedFullName =
        validatedData.data.fullName ?? existingData.data.fullName;

    await updateDoc(userRef, {
        ...validatedData.data,
        updatedAt: serverTimestamp()
    });

    const publicProfileRef = doc(db, "publicHostProfiles", uid);
    const publicProfileSnapshot = await getDoc(publicProfileRef);
    const joinedAt =
        publicProfileSnapshot.data()?.joinedAt ??
        snapshot.data().createdAt ??
        serverTimestamp();

    await setDoc(
        publicProfileRef,
        {
            uid,
            fullName: updatedFullName,
            joinedAt,
        },
        { merge: true },
    );
}