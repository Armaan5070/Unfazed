import api from "../../api/axiosInstance";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import Navbar from "../../components/navbar";
import { useToast } from "../../context/toastContext";


const days = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

const withoutScheduleMetadata = (schedule) => {
  const cleanSchedule = { ...schedule };
  delete cleanSchedule._id;
  delete cleanSchedule.__v;
  delete cleanSchedule.therapistId;
  delete cleanSchedule.message;
  return cleanSchedule;
};

const defaultSchedule = {
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,

  sessionDurationMinutes: 50,
  bufferTimeMinutes: 10,
  minimumAdvanceTime: 120,

  weeklySchedule: [
    {
      day: "monday",
      isWorking: true,
      slots: [
        {
          startTime: "09:00",
          endTime: "17:00",
        },
      ],
    },
    {
      day: "tuesday",
      isWorking: true,
      slots: [
        {
          startTime: "10:00",
          endTime: "16:00",
        },
      ],
    },
    {
      day: "wednesday",
      isWorking: true,
      slots: [
        {
          startTime: "09:00",
          endTime: "18:00",
        },
      ],
    },
    {
      day: "thursday",
      isWorking: true,
      slots: [
        {
          startTime: "09:00",
          endTime: "17:00",
        },
      ],
    },
    {
      day: "friday",
      isWorking: true,
      slots: [
        {
          startTime: "09:00",
          endTime: "17:00",
        },
      ],
    },
    {
      day: "saturday",
      isWorking: false,
      slots: [
        {
          startTime: "09:00",
          endTime: "17:00",
        },
      ],
    },
    {
      day: "sunday",
      isWorking: false,
      slots: [
        {
          startTime: "09:00",
          endTime: "17:00",
        },
      ],
    },
  ],

  blockedDates: [],
};

function WeeklyAvailabilityDay({ control, day, index, register, watch }) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `weeklySchedule.${index}.slots`
  });
  const enabled = watch(`weeklySchedule.${index}.isWorking`);
  const dayLabel = day.charAt(0).toUpperCase() + day.slice(1);

  return (
    <article className="rounded-lg border border-zinc-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-sm font-medium text-zinc-800">
          <input
            type="checkbox"
            className="h-4 w-4 accent-black"
            {...register(`weeklySchedule.${index}.isWorking`)}
          />
          {dayLabel}
        </label>
        <span className={`text-xs ${enabled ? "text-green-700" : "text-zinc-500"}`}>
          {enabled ? "Available" : "Day off"}
        </span>
      </div>

      <input
        type="hidden"
        value={day}
        {...register(`weeklySchedule.${index}.day`)}
      />

      {enabled && (
        <div className="mt-4 space-y-3">
          {fields.length === 0 && (
            <p className="text-sm text-zinc-500">
              No times set for this day yet.
            </p>
          )}
          {fields.map((field, slotIndex) => (
            <div
              key={field.id}
              className="flex flex-wrap items-end gap-3 rounded-md bg-zinc-50 p-3"
            >
              <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
                From
                <input
                  type="time"
                  disabled={!enabled}
                  className="rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-sm text-zinc-900 focus:border-black focus:outline-none disabled:bg-zinc-100"
                  {...register(
                    `weeklySchedule.${index}.slots.${slotIndex}.startTime`
                  )}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
                Until
                <input
                  type="time"
                  disabled={!enabled}
                  className="rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-sm text-zinc-900 focus:border-black focus:outline-none disabled:bg-zinc-100"
                  {...register(
                    `weeklySchedule.${index}.slots.${slotIndex}.endTime`
                  )}
                />
              </label>
              <button
                type="button"
                onClick={() => remove(slotIndex)}
                className="rounded-md px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                aria-label={`Remove ${dayLabel} time range ${slotIndex + 1}`}
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              append({ startTime: "09:00", endTime: "17:00" })
            }
            className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-white"
          >
            Add time range
          </button>
        </div>
      )}
    </article>
  );
}

export default function Schedule() {
  const [loading, setLoading] = useState(true);
  const [leaveDate, setLeaveDate] = useState("");
  const [hasSaved, setHasSaved] = useState(false);
  const { showToast } = useToast();
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { isSubmitting, isDirty },
  } = useForm({
    defaultValues: defaultSchedule,
  });

  // Load an existing schedule when the page opens
  useEffect(() => {
    const loadSchedule = async () => {
      try {
        const response = await api.get("therapist/schedule");

        if (response.status === 404) {
          return;
        }

        const data = response.data;

        // Strip metadata properties that shouldn't be in form state
        const cleanData = withoutScheduleMetadata(data);

        // Ensure day is populated for every schedule row
        if (cleanData.weeklySchedule && Array.isArray(cleanData.weeklySchedule)) {
          cleanData.weeklySchedule = cleanData.weeklySchedule.map((item, index) => ({
            ...item,
            day: days[index] || item.day,
            slots: Array.isArray(item.slots) ? item.slots : [],
          }));
        }

        cleanData.blockedDates = cleanData.blockedDates || [];

        // Put database data into the form
        reset(cleanData);
        setHasSaved(true);
      } catch (error) {
        if (error.response?.status !== 404) {
          showToast(
            error.response?.data?.message || "Could not load your schedule.",
            "error",
            "Schedule unavailable"
          );
        }
      } finally {
        setLoading(false);
      }
    };

    loadSchedule();
  }, [reset, showToast]);

  const onSubmit = async (data) => {
    try {
      // Guarantee `day` is explicitly included in each weeklySchedule item before sending
      const payload = {
        ...data,
        weeklySchedule: data.weeklySchedule.map((item, index) => ({
          ...item,
          day: days[index],
        })),
      };

      const response = await api.put("therapist/schedule", payload);


      const savedSchedule = response.data.schedule || response.data;

      // Clean metadata before resetting form state
      const cleanSchedule = withoutScheduleMetadata(savedSchedule);

      if (cleanSchedule.weeklySchedule) {
        cleanSchedule.weeklySchedule = cleanSchedule.weeklySchedule.map((item, index) => ({
          ...item,
          day: days[index],
        }));
      }

      cleanSchedule.blockedDates = cleanSchedule.blockedDates || [];

      // Update form with clean object
      reset(cleanSchedule);
      setHasSaved(true);
      showToast("Your availability changes are now saved.", "success", "Schedule saved");
    } catch (error) {
      console.error("Error saving schedule:", error);
      showToast(
        error.response?.data?.message || "Your schedule changes could not be saved.",
        "error",
        "Save failed"
      );
    }
  };

  if (loading) {
    return <p className="p-4 text-sm text-zinc-500">Loading schedule...</p>;
  }
  return (
    <>
      <Navbar />
      <div className="max-w-2xl mx-auto my-4 sm:my-8 p-4 sm:p-6 bg-white border border-zinc-200 rounded-xl shadow-sm text-zinc-900 space-y-8">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight border-b border-zinc-200 pb-4">
          My Schedule
        </h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          <section className="space-y-4">
  <div>
    <h2 className="text-base font-medium text-zinc-900">
      Set your weekly timings
    </h2>
    <p className="mt-1 text-sm text-zinc-500">
      Choose the days you work, then add one or more time ranges.
    </p>
  </div>

  <div className="space-y-3">
    {days.map((day, index) => (
      <WeeklyAvailabilityDay
        key={day}
        control={control}
        day={day}
        index={index}
        register={register}
        watch={watch}
      />
    ))}
  </div>
</section>

<section className="space-y-4">
  <h2 className="text-base font-medium text-zinc-900 border-b border-zinc-100 pb-2">
    Session preferences
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="sessionDuration"
                  className="block text-xs font-medium text-zinc-600 mb-1.5"
                >
                  Session Duration
                </label>

                <select
                  id="sessionDuration"
                  className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
                  {...register("sessionDurationMinutes", {
                    valueAsNumber: true,
                  })}
                >
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                  <option value={90}>90 minutes</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="bufferTime"
                  className="block text-xs font-medium text-zinc-600 mb-1.5"
                >
                  Buffer Time
                </label>

                <select
                  id="bufferTime"
                  className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
                  {...register("bufferTimeMinutes", {
                    valueAsNumber: true,
                  })}
                >
                  <option value={0}>No buffer</option>
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="minimumAdvanceTime"
                  className="block text-xs font-medium text-zinc-600 mb-1.5"
                >
                  Minimum Advance Notice
                </label>

                <select
                  id="minimumAdvanceTime"
                  className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
                  {...register("minimumAdvanceTime", {
                    valueAsNumber: true,
                  })}
                >
                  <option value={0}>No minimum</option>
                  <option value={30}>30 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={120}>2 hours</option>
                  <option value={1440}>24 hours</option>
                  <option value={2880}>48 hours</option>
                </select>
              </div>
            </div>
          </section>

          {/* TIMEZONE */}

          <section className="space-y-4">
            <h2 className="text-base font-medium text-zinc-900 border-b border-zinc-100 pb-2">
              Timezone
            </h2>

            <div>
              <input
                type="text"
                className="w-full sm:w-80 rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
                {...register("timeZone")}
              />
            </div>
          </section>



          <section className="space-y-3">
            <h2 className="text-base font-medium text-zinc-900 border-b border-zinc-100 pb-2">
              Days Off / Leave
            </h2>

            <p className="text-xs text-zinc-500">
              Select the dates you want to mark as leave.
            </p>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label
                  htmlFor="leaveDate"
                  className="block text-xs font-medium text-zinc-700 mb-1"
                >
                  Leave date
                </label>

                <input
                  id="leaveDate"
                  type="date"
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-300"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!leaveDate) return;

                  const currentDates = watch("blockedDates") || [];

                  if (currentDates.includes(leaveDate)) return;

                  setValue("blockedDates", [...currentDates, leaveDate], {
                    shouldDirty: true,
                    shouldValidate: true,
                  });

                  setLeaveDate("");
                }}
                disabled={!leaveDate}
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add
              </button>
            </div>

            {watch("blockedDates")?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-zinc-700">
                  Selected leave dates
                </p>

                <div className="flex flex-wrap gap-2">
                  {watch("blockedDates").map((date) => (
                    <div
                      key={date}
                      className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm text-zinc-700"
                    >
                      <span>{date}</span>

                      <button
                        type="button"
                        onClick={() => {
                          const currentDates = watch("blockedDates") || [];

                          setValue(
                            "blockedDates",
                            currentDates.filter((item) => item !== date),
                            {
                              shouldDirty: true,
                              shouldValidate: true,
                            }
                          );
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded text-lg leading-none text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remove ${date}`}
                        title={`Remove ${date}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </section>




          <div className="flex flex-col gap-3 border-t border-zinc-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p
              className={`text-sm ${
                isDirty ? "text-amber-700" : "text-green-700"
              }`}
              role="status"
            >
              {isDirty
                ? "You have unsaved changes."
                : hasSaved
                  ? "All schedule changes are saved."
                  : "Set your schedule and save to publish your availability."}
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-5 py-2.5 bg-black text-white text-sm font-medium rounded-md hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting ? "Saving..." : "Save Schedule"}
            </button>
          </div>
        </form>
      </div>
    </>
  );

}