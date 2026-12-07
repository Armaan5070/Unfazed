import { useContext, useEffect, useState } from "react"
import { AuthContext } from "../context/authContext.js"
import { Link } from "react-router-dom"
import api from "../api/axiosInstance";
import { useToast } from "../context/toastContext";
export default function Profile() {
    const { userData, setUserData } = useContext(AuthContext);
    const [isSlugAvailable, setSlugAvailable] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isPhotoSaving, setIsPhotoSaving] = useState(false);
    const [photoError, setPhotoError] = useState(false);
    const { showToast } = useToast();
    const avatarUrl = userData?.profileImageUrl ||
        (userData?.hasProfileImage
            ? api.getUri({ url: `client/${encodeURIComponent(userData.slug)}/avatar` })
            : "");

    async function saveChanges(e) {
        e.preventDefault();

        try {
            setIsSaving(true);
            const dataToSend = {
                ...userData,
                languages: userData.languages
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean),

                specializations: userData.specializations
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean),
            };

            await api.put('/therapist/profile/me', dataToSend);
            setUserData((current) => ({
                ...current,
                ...dataToSend,
                slug: dataToSend.slug.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
                languages: dataToSend.languages.join(", "),
                specializations: dataToSend.specializations.join(", ")
            }));
            showToast("Your profile updates are now saved.", "success", "Profile saved");
        } catch (err) {
            showToast(
                err.response?.data?.message || "Your profile changes could not be saved.",
                "error",
                "Save failed"
            );
        } finally {
            setIsSaving(false);
        }
    }

    async function uploadPhoto(e) {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            showToast("Choose a JPEG, PNG, or WebP image.", "error", "Unsupported image");
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            showToast("Profile photos must be 2 MB or smaller.", "error", "Image too large");
            return;
        }

        const formData = new FormData();
        formData.append("photo", file);
        try {
            setIsPhotoSaving(true);
            await api.post("/therapist/profile/me/photo", formData);
            setUserData((current) => ({
                ...current,
                profileImageUrl: "",
                hasProfileImage: true
            }));
            setPhotoError(false);
            showToast("Your profile photo was uploaded.", "success", "Photo saved");
        } catch (error) {
            showToast(
                error.response?.data?.message || "Could not upload your profile photo.",
                "error",
                "Photo upload failed"
            );
        } finally {
            setIsPhotoSaving(false);
        }
    }

    async function removePhoto() {
        try {
            setIsPhotoSaving(true);
            await api.delete("/therapist/profile/me/photo");
            setUserData((current) => ({
                ...current,
                profileImageUrl: "",
                hasProfileImage: false
            }));
            setPhotoError(false);
            showToast("Your profile photo was removed.", "success", "Photo removed");
        } catch (error) {
            showToast(
                error.response?.data?.message || "Could not remove your profile photo.",
                "error",
                "Photo removal failed"
            );
        } finally {
            setIsPhotoSaving(false);
        }
    }

    useEffect(() => {
        const slug = userData?.slug;
        if (!slug) return;

        const timeOut = setTimeout(async () => {
            try {
                const slugResponse = await api.get("therapist/dashboard/slugcheck", {
                    params: {
                        slug,
                        _id: userData?._id
                    }
                });
                setSlugAvailable(slugResponse.data.slugAvailable);
            } catch (error) {
                setSlugAvailable(null);
                showToast(
                    error.response?.data?.message || "Could not check the profile URL.",
                    "error",
                    "Profile URL check failed"
                );
            }
        }, 500)

        return () => { clearTimeout(timeOut) };

    }, [userData?.slug, userData?._id, showToast]);





    function handleChange(e) {
        const { name, value } = e.target;
        setUserData((d) => ({
            ...d,
            [name]: value
        }))
    }

    if (!userData) {
        return (
            <>
                <div>
                    Login to manage your profile
                </div>
            </>
        )
    }
    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mx-auto w-full max-w-6xl">

                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-semibold text-gray-900">
                            Profile settings
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                            Manage your profile information and settings
                        </p>
                    </div>

                    <Link
                        to={`/${userData.slug}`}
                        className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
                    >
                        View Public Profile
                    </Link>
                </div>

                {/* Main Card */}
                <div className="flex flex-col gap-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm md:flex-row">

                    {/* Profile Card */}
                    <div className="flex w-full flex-col items-center gap-5 rounded-lg border border-gray-200 bg-gray-50 p-6 md:w-56">

                        <div className="h-32 w-32 overflow-hidden rounded-full border-4 border-white shadow-sm">
                            {avatarUrl && !photoError ? (
                                <img
                                    src={avatarUrl}
                                    alt={`${userData.name || "Therapist"} profile`}
                                    onError={() => setPhotoError(true)}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div
                                    className="flex h-full w-full items-center justify-center bg-gray-200 text-3xl font-semibold text-gray-600"
                                    aria-label="No profile photo"
                                >
                                    {userData.name?.charAt(0)?.toUpperCase() || "T"}
                                </div>
                            )}
                        </div>

                        <div className="w-full space-y-3">
                            <label className="block text-center text-sm font-medium text-gray-700">
                                Profile photo
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={uploadPhoto}
                                    disabled={isPhotoSaving}
                                    className="mt-2 block w-full text-xs text-gray-500 file:mr-2 file:rounded-md file:border-0 file:bg-gray-200 file:px-3 file:py-2 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-300"
                                />
                            </label>
                            <button
                                type="button"
                                onClick={removePhoto}
                                disabled={isPhotoSaving || (!avatarUrl && !userData.hasProfileImage)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isPhotoSaving ? "Saving photo..." : "Remove photo"}
                            </button>
                        </div>

                        <div className="text-center">
                            <h3 className="font-medium text-gray-900">
                                {userData.name || "Your Name"}
                            </h3>
                            <p className="text-sm text-gray-500">
                                Therapist
                            </p>
                        </div>

                        <div className="flex w-full items-center justify-between border-t border-gray-200 pt-4">
                            <div>
                                <label htmlFor="onlineStatus" className="text-sm font-medium text-gray-700">
                                    Online status
                                </label>
                                <p className="text-xs text-gray-500">Shown on your public therapist profile.</p>
                            </div>
                            <button
                                id="onlineStatus"
                                type="button"
                                role="switch"
                                aria-checked={Boolean(userData.onlineStatus)}
                                onClick={() => setUserData((current) => ({
                                    ...current,
                                    onlineStatus: !current.onlineStatus
                                }))}
                                className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition ${
                                    userData.onlineStatus ? "bg-green-600" : "bg-gray-300"
                                }`}
                            >
                                <span
                                    className={`inline-block h-5 w-5 translate-y-0.5 transform rounded-full bg-white transition ${
                                        userData.onlineStatus ? "translate-x-5" : "translate-x-0.5"
                                    }`}
                                />
                            </button>
                            <span className="text-xs text-gray-500">
                                {userData.onlineStatus ? "Online" : "Offline"}
                            </span>
                        </div>
                    </div>

                    {/* Information */}
                    <div className="flex-1">

                        {/* Tabs */}
                        <div className="mb-6 border-b border-gray-200">
                            <ul className="flex gap-6">
                                <li>
                                    <a
                                        href="#basicInfo"
                                        className="inline-block pb-3 text-sm text-gray-500 hover:text-gray-900"
                                    >
                                        Basic Info
                                    </a>
                                </li>

                                <li>
                                    <a
                                        href="#practice"
                                        className="inline-block pb-3 text-sm text-gray-500 hover:text-gray-900"
                                    >
                                        Practice
                                    </a>
                                </li>

                                <li>
                                    <a
                                        href="#url"
                                        className="inline-block pb-3 text-sm text-gray-500 hover:text-gray-900"
                                    >
                                        Security
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <form onSubmit={saveChanges} className="space-y-8">

                            {/* Basic Info */}
                            <div id="basicInfo">
                                <h3 className="mb-4 text-lg font-medium text-gray-900">
                                    Basic Information
                                </h3>

                                <div className="grid gap-5 md:grid-cols-2">

                                    <div className="flex flex-col gap-2">
                                        <label
                                            htmlFor="name"
                                            className="text-sm font-medium text-gray-700"
                                        >
                                            Name
                                        </label>

                                        <input
                                            type="text"
                                            name="name"
                                            id="name"
                                            value={userData.name}
                                            onChange={handleChange}
                                            className="rounded-md border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2 md:col-span-2">
                                        <label
                                            htmlFor="profileImageUrl"
                                            className="text-sm font-medium text-gray-700"
                                        >
                                            Or use a profile photo link
                                        </label>

                                        <input
                                            type="url"
                                            name="profileImageUrl"
                                            id="profileImageUrl"
                                            value={userData.profileImageUrl || ""}
                                            onChange={(e) => {
                                                setPhotoError(false);
                                                handleChange(e);
                                            }}
                                            placeholder="https://example.com/your-photo.jpg"
                                            className="rounded-md border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                                        />
                                        <p className="text-xs text-gray-500">
                                            Use an HTTPS image link, or upload a JPEG, PNG, or WebP file (up to 2 MB).
                                        </p>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label
                                            htmlFor="languages"
                                            className="text-sm font-medium text-gray-700"
                                        >
                                            Languages
                                        </label>

                                        <input
                                            type="text"
                                            name="languages"
                                            id="languages"
                                            value={userData.languages}
                                            onChange={handleChange}
                                            className="rounded-md border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2 md:col-span-2">
                                        <label
                                            htmlFor="bio"
                                            className="text-sm font-medium text-gray-700"
                                        >
                                            Biography
                                        </label>

                                        <textarea
                                            id="bio"
                                            name="bio"
                                            rows="4"
                                            value={userData.bio}
                                            onChange={handleChange}
                                            className="resize-none rounded-md border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                                        />
                                    </div>

                                </div>
                            </div>

                            {/* Practice */}
                            <div
                                id="practice"
                                className="border-t border-gray-200 pt-6"
                            >
                                <h3 className="mb-4 text-lg font-medium text-gray-900">
                                    Practice
                                </h3>

                                <div className="flex flex-col gap-2">
                                    <label
                                        htmlFor="specialization"
                                        className="text-sm font-medium text-gray-700"
                                    >
                                        Specializations
                                    </label>

                                    <input
                                        type="text"
                                        name="specializations"
                                        id="specialization"
                                        value={userData.specializations}
                                        onChange={handleChange}
                                        className="rounded-md border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                                    />
                                </div>
                            </div>

                            {/* Security */}
                            <div
                                id="url"
                                className="border-t border-gray-200 pt-6"
                            >
                                <h3 className="mb-4 text-lg font-medium text-gray-900">
                                    Security
                                </h3>

                                <div className="grid gap-5 md:grid-cols-2">

                                    <div className="flex flex-col gap-2">
                                        <label
                                            htmlFor="email"
                                            className="text-sm font-medium text-gray-700"
                                        >
                                            Email
                                        </label>

                                        <input
                                            type="email"
                                            name="email"
                                            id="email"
                                            value={userData.email}
                                            readOnly
                                            className="cursor-not-allowed rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm text-gray-500 outline-none"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label
                                            htmlFor="slug"
                                            className="text-sm font-medium text-gray-700"
                                        >
                                            Profile Slug
                                        </label>

                                        <input
                                            type="text"
                                            name="slug"
                                            id="slug"
                                            value={userData.slug}
                                            onChange={handleChange}
                                            className="rounded-md border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                                        />

                                        <div className="slugInfo text-xs italic">
                                            {(!userData.slug || isSlugAvailable === "invalid") && (
                                                <div className="text-red-500">Invalid slug</div>
                                            )}

                                            {isSlugAvailable === false && (
                                                <div className="text-red-500">Slug Not Available.</div>
                                            )}

                                            {isSlugAvailable === true && (
                                                <div className="text-green-600">Slug Available.</div>
                                            )}</div>
                                    </div>

                                </div>
                            </div>

                            {/* Save */}
                            <div className="flex justify-end border-t border-gray-200 pt-6">
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="rounded-md bg-gray-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {isSaving ? "Saving..." : "Save Changes"}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}