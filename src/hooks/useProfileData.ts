
import { useState, useEffect } from "react";
import type { Session } from "@/lib/session";
import { api } from "@/starter/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface Profile {
  id: string;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
  bio: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_paid: boolean;
}

interface FormData {
  username: string;
  first_name: string;
  last_name: string;
  bio: string;
  phone: string;
}

export const useProfileData = (session: Session | null) => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    username: "",
    first_name: "",
    last_name: "",
    bio: "",
    phone: "",
  });

  useEffect(() => {
    if (!session?.user) {
      navigate("/login");
      return;
    }
    fetchProfile();
  }, [session, navigate]);

  const fetchProfile = async () => {
    if (!session?.user?.id) return;

    try {
      const { data, error } = await api
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();

      if (error) {
        console.error("Error fetching profile:", error);
        toast.error("Failed to load profile");
        return;
      }

      if (data) {
        setProfile(data);
        setFormData({
          username: data.username || "",
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          bio: data.bio || "",
          phone: data.phone || "",
        });
      }
    } catch (error) {
      console.error("Error in fetchProfile:", error);
      toast.error("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user?.id) return;

    setSaving(true);
    try {
      const { error } = await api
        .from("profiles")
        .update({
          username: formData.username || null,
          first_name: formData.first_name || null,
          last_name: formData.last_name || null,
          bio: formData.bio || null,
          phone: formData.phone || null,
        })
        .eq("id", session.user.id);

      if (error) {
        console.error("Error updating profile:", error);
        toast.error(/unique|duplicate/i.test(error.message) ? "That username is taken" : "Failed to update profile");
      } else {
        toast.success("Profile updated successfully!");
        // Refresh the profile data
        fetchProfile();
      }
    } catch (error) {
      console.error("Error in handleSave:", error);
      toast.error("An unexpected error occurred");
    } finally {
      setSaving(false);
    }
  };

  return {
    profile,
    loading,
    saving,
    formData,
    handleInputChange,
    handleSave,
  };
};
