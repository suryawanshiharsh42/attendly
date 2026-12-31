
import { useRef, useState } from "react";
import {
  Download,
  Database,
  ShieldCheck,
  FileJson,
  FileSpreadsheet,
  Upload,
  AlertCircle,
  CheckCircle2,
  Trash2,
  TriangleAlert,
  Target,
  Bell,
  BellRing,
} from "lucide-react";

import { useApp } from "../context/AppContext";
import {
  createBackup,
  downloadBackup,
  validateBackup,
  type AttendlyBackup,
} from "../utils/backup";
import {
  exportLectureCsv,
  exportCourseAttendanceCsv,
} from "../utils/csvExport";
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendNotification,
} from "../utils/notifications";
import {
  getNotificationSettings,
  updateNotificationSetting,
} from "../utils/notificationSettings";
import type { NotificationSettings } from "../types";

export default function Settings() {
  const {
    courses,
    lectures,
    semesters,
    replaceAllData,
    defaultAttendanceTarget,
    setDefaultAttendanceTarget,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [exportMessage, setExportMessage] = useState("");
  const [csvMessage, setCsvMessage] = useState("");
  const [importError, setImportError] = useState("");
  const [selectedBackup, setSelectedBackup] =
    useState<AttendlyBackup | null>(null);
  const [importMessage, setImportMessage] = useState("");
  const [clearMessage, setClearMessage] = useState("");

  const [notificationPermission, setNotificationPermission] =
    useState(getNotificationPermission);

  const [notificationMessage, setNotificationMessage] = useState("");

  const [notificationSettings, setNotificationSettings] =
    useState<NotificationSettings>(getNotificationSettings);

  function handleExport() {
    const backup = createBackup(
      courses,
      lectures,
      semesters,
      defaultAttendanceTarget
    );

    downloadBackup(backup);

    setExportMessage(
      "Your Attendly backup has been downloaded successfully."
    );
  }

  function handleLectureCsvExport() {
    exportLectureCsv(courses, lectures);
    setCsvMessage("Lecture attendance CSV exported successfully.");
  }

  function handleCourseCsvExport() {
    exportCourseAttendanceCsv(courses, lectures);
    setCsvMessage("Course attendance CSV exported successfully.");
  }

  function handleNotificationSettingChange(
    key: keyof NotificationSettings,
    enabled: boolean
  ) {
    const updatedSettings = updateNotificationSetting(key, enabled);
    setNotificationSettings(updatedSettings);
  }

  async function handleEnableNotifications() {
    setNotificationMessage("");

    const permission = await requestNotificationPermission();

    setNotificationPermission(permission);

    if (permission === "granted") {
      setNotificationMessage("Notifications enabled successfully.");
    } else if (permission === "denied") {
      setNotificationMessage(
        "Notifications were blocked. You may need to allow them in your browser settings."
      );
    } else {
      setNotificationMessage(
        "Notifications are not supported by this browser."
      );
    }
  }

  function handleTestNotification() {
    const sent = sendNotification(
      "Attendly notifications are working!",
      "Your browser notifications are configured correctly."
    );

    setNotificationMessage(
      sent
        ? "Test notification sent successfully."
        : "Unable to send notification. Check your browser permission."
    );
  }

  async function handleFileSelection(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    setImportError("");
    setImportMessage("");
    setSelectedBackup(null);

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".json")) {
      setImportError("Please select a valid JSON backup file.");
      event.target.value = "";
      return;
    }

    try {
      const fileText = await file.text();
      const parsedData: unknown = JSON.parse(fileText);

      if (!validateBackup(parsedData)) {
        setImportError(
          "This file is not a valid Attendly backup or its data is corrupted."
        );
        event.target.value = "";
        return;
      }

      setSelectedBackup(parsedData);
    } catch {
      setImportError(
        "Unable to read this file. Please select a valid JSON backup."
      );
      event.target.value = "";
    }
  }

  function handleImport() {
    if (!selectedBackup) return;

    const confirmed = window.confirm(
      `Import this backup?\n\n` +
      `Courses: ${selectedBackup.data.courses.length}\n` +
      `Semesters: ${selectedBackup.data.semesters.length}\n` +
      `Lectures: ${selectedBackup.data.lectures.length}\n` +
      `Default attendance target: ${
        selectedBackup.data.defaultAttendanceTarget !== undefined
          ? `${selectedBackup.data.defaultAttendanceTarget}%`
          : "Not included (current setting will be preserved)"
      }\n\n` +
      `This will replace ALL your current Attendly data.`
    );

    if (!confirmed) return;

    replaceAllData(selectedBackup.data);

    if (selectedBackup.data.defaultAttendanceTarget !== undefined) {
      setDefaultAttendanceTarget(
        selectedBackup.data.defaultAttendanceTarget
      );
    }

    setSelectedBackup(null);
    setImportError("");
    setImportMessage(
      "Your backup has been imported successfully."
    );
    setClearMessage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleClearAllData() {
    const firstConfirmation = window.confirm(
      "Are you sure you want to delete all your Attendly data?\n\n" +
      "This will remove all courses, semesters and lecture records."
    );

    if (!firstConfirmation) return;

    const secondConfirmation = window.confirm(
      "FINAL WARNING!\n\n" +
      "All your academic records will be permanently deleted " +
      "from this browser.\n\n" +
      "Make sure you have exported a backup if you need one.\n\n" +
      "Do you really want to continue?"
    );

    if (!secondConfirmation) return;

    replaceAllData({
      courses: [],
      lectures: [],
      semesters: [],
    });

    setSelectedBackup(null);
    setImportError("");
    setImportMessage("");
    setExportMessage("");
    setCsvMessage("");
    setClearMessage("All Attendly data has been cleared successfully.");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleTargetChange(value: string) {
    const target = Number(value);

    if (Number.isInteger(target) && target >= 1 && target <= 100) {
      setDefaultAttendanceTarget(target);
    }
  }

  function getPermissionLabel() {
    switch (notificationPermission) {
      case "granted":
        return "Enabled";
      case "denied":
        return "Blocked";
      case "default":
        return "Not enabled";
      case "unsupported":
        return "Not supported";
    }
  }

  return (
    <section className="settings-page">
      <div className="courses-heading">
        <div>
          <p className="welcome-label">PREFERENCES & DATA</p>
          <h2>Settings</h2>
          <p>Manage your preferences and application data.</p>
        </div>
      </div>

      {/* Attendance Preferences */}
      <div className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">
            <Target size={21} />
          </div>

          <div>
            <h3>Attendance Preferences</h3>
            <p>Customize your default attendance requirements.</p>
          </div>
        </div>

        <div className="settings-card">
          <div className="settings-card-info">
            <div className="settings-card-icon">
              <Target size={22} />
            </div>

            <div>
              <h4>Default Attendance Target</h4>
              <p>
                Set the attendance percentage automatically selected
                when creating a new course.
              </p>

              <span className="settings-data-count">
                Existing courses will keep their individual targets.
              </span>
            </div>
          </div>

          <div className="target-setting-control">
            <input
              type="number"
              min="1"
              max="100"
              step="1"
              value={defaultAttendanceTarget}
              onChange={(event) =>
                handleTargetChange(event.target.value)
              }
              aria-label="Default attendance target percentage"
            />

            <span>%</span>
          </div>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">
            <Bell size={21} />
          </div>

          <div>
            <h3>Notifications</h3>
            <p>Manage your lecture reminders and attendance alerts.</p>
          </div>
        </div>

        <div className="settings-card">
          <div className="settings-card-info">
            <div className="settings-card-icon">
              <BellRing size={22} />
            </div>

            <div>
              <h4>Browser Notifications</h4>
              <p>
                Allow Attendly to display notifications in your browser.
              </p>

              <span className="settings-data-count">
                Permission status: {getPermissionLabel()}
              </span>
            </div>
          </div>

          <div className="csv-export-actions">
            {notificationPermission !== "granted" &&
              notificationPermission !== "unsupported" && (
                <button
                  className="primary-button"
                  onClick={handleEnableNotifications}
                >
                  <Bell size={17} />
                  Enable Notifications
                </button>
              )}

            <button
              className="secondary-button"
              onClick={handleTestNotification}
              disabled={notificationPermission !== "granted"}
            >
              <BellRing size={17} />
              Send Test
            </button>
          </div>
        </div>

        {/* Individual notification preferences */}
        <div className="settings-card">
          <div className="settings-card-info">
            <div className="settings-card-icon">
              <Bell size={22} />
            </div>

            <div>
              <h4>Lecture Reminders</h4>
              <p>
                Receive a notification 15 minutes before an upcoming lecture.
              </p>
            </div>
          </div>

          <label className="notification-preference-control">
            <input
              type="checkbox"
              checked={notificationSettings.lectureRemindersEnabled}
              onChange={(event) =>
                handleNotificationSettingChange(
                  "lectureRemindersEnabled",
                  event.target.checked
                )
              }
            />
            <span>
              {notificationSettings.lectureRemindersEnabled
                ? "On"
                : "Off"}
            </span>
          </label>
        </div>

        <div className="settings-card">
          <div className="settings-card-info">
            <div className="settings-card-icon">
              <Target size={22} />
            </div>

            <div>
              <h4>Attendance Alerts</h4>
              <p>
                Get notified when your attendance status changes,
                including warnings and recovery alerts.
              </p>
            </div>
          </div>

          <label className="notification-preference-control">
            <input
              type="checkbox"
              checked={notificationSettings.attendanceAlertsEnabled}
              onChange={(event) =>
                handleNotificationSettingChange(
                  "attendanceAlertsEnabled",
                  event.target.checked
                )
              }
            />
            <span>
              {notificationSettings.attendanceAlertsEnabled
                ? "On"
                : "Off"}
            </span>
          </label>
        </div>

        {notificationMessage && (
          <p
            className={
              notificationPermission === "granted"
                ? "settings-success-message"
                : "settings-error-message"
            }
          >
            {notificationPermission === "granted" ? (
              <ShieldCheck size={16} />
            ) : (
              <AlertCircle size={16} />
            )}
            {notificationMessage}
          </p>
        )}

        {notificationPermission === "unsupported" && (
          <p className="settings-error-message">
            <AlertCircle size={16} />
            Your browser does not support notifications.
          </p>
        )}
      </div>

      {/* Data Management */}
      <div className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">
            <Database size={21} />
          </div>

          <div>
            <h3>Data Management</h3>
            <p>Keep your academic records safe.</p>
          </div>
        </div>

        {/* JSON Backup */}
        <div className="settings-card">
          <div className="settings-card-info">
            <div className="settings-card-icon">
              <FileJson size={22} />
            </div>

            <div>
              <h4>Export Your Data</h4>
              <p>
                Download a complete backup of your courses, semesters,
                lecture records and attendance preferences as a JSON file.
              </p>

              <span className="settings-data-count">
                {courses.length} courses · {semesters.length} semesters ·{" "}
                {lectures.length} lectures · Target: {defaultAttendanceTarget}%
              </span>
            </div>
          </div>

          <button className="primary-button" onClick={handleExport}>
            <Download size={17} />
            Export Backup
          </button>
        </div>

        {exportMessage && (
          <p className="settings-success-message">
            <ShieldCheck size={16} />
            {exportMessage}
          </p>
        )}

        {/* CSV Export */}
        <div className="settings-card">
          <div className="settings-card-info">
            <div className="settings-card-icon">
              <FileSpreadsheet size={22} />
            </div>

            <div>
              <h4>Export Attendance as CSV</h4>
              <p>
                Download spreadsheet-friendly reports of your lecture
                records or course-wise attendance performance.
              </p>

              <span className="settings-data-count">
                CSV files can be opened in Excel and Google Sheets.
              </span>
            </div>
          </div>

          <div className="csv-export-actions">
            <button
              className="secondary-button"
              onClick={handleLectureCsvExport}
            >
              <Download size={17} />
              Lecture Records
            </button>

            <button
              className="secondary-button"
              onClick={handleCourseCsvExport}
            >
              <Download size={17} />
              Course Summary
            </button>
          </div>
        </div>

        {csvMessage && (
          <p className="settings-success-message">
            <ShieldCheck size={16} />
            {csvMessage}
          </p>
        )}

        {/* Import Backup */}
        <div className="settings-card">
          <div className="settings-card-info">
            <div className="settings-card-icon">
              <Upload size={22} />
            </div>

            <div>
              <h4>Import Backup</h4>
              <p>
                Restore your courses, semesters, lecture records
                and saved attendance preferences from a previously
                exported Attendly JSON backup.
              </p>

              <span className="settings-data-count">
                Your current data will be replaced.
              </span>
            </div>
          </div>

          <button
            className="secondary-button"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={17} />
            Choose Backup
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelection}
            style={{ display: "none" }}
          />
        </div>

        {importError && (
          <p className="settings-error-message">
            <AlertCircle size={16} />
            {importError}
          </p>
        )}

        {selectedBackup && (
          <div className="import-preview">
            <div className="import-preview-heading">
              <div>
                <h4>Backup Preview</h4>
                <p>Review the data before importing.</p>
              </div>

              <CheckCircle2 size={22} />
            </div>

            <div className="import-preview-stats">
              <div>
                <strong>{selectedBackup.data.courses.length}</strong>
                <span>Courses</span>
              </div>

              <div>
                <strong>{selectedBackup.data.semesters.length}</strong>
                <span>Semesters</span>
              </div>

              <div>
                <strong>{selectedBackup.data.lectures.length}</strong>
                <span>Lectures</span>
              </div>
            </div>

            <p className="import-warning">
              <AlertCircle size={16} />
              {selectedBackup.data.defaultAttendanceTarget !== undefined
                ? `Default attendance target: ${selectedBackup.data.defaultAttendanceTarget}%.`
                : "This is an older backup. Your current default attendance target will be preserved."}
            </p>

            <button
              className="primary-button"
              onClick={handleImport}
            >
              <Upload size={17} />
              Confirm Import
            </button>
          </div>
        )}

        {importMessage && (
          <p className="settings-success-message">
            <ShieldCheck size={16} />
            {importMessage}
          </p>
        )}
      </div>

      {/* Danger Zone */}
      <div className="settings-section danger-zone">
        <div className="settings-section-heading">
          <div className="danger-zone-icon">
            <TriangleAlert size={21} />
          </div>

          <div>
            <h3>Danger Zone</h3>
            <p>Irreversible actions affecting your application data.</p>
          </div>
        </div>

        <div className="settings-card danger-card">
          <div className="settings-card-info">
            <div className="danger-card-icon">
              <Trash2 size={22} />
            </div>

            <div>
              <h4>Clear All Data</h4>
              <p>
                Permanently delete all courses, semesters and
                lecture records stored in this browser.
              </p>

              <span className="settings-data-count">
                {courses.length} courses · {semesters.length} semesters ·{" "}
                {lectures.length} lectures will be deleted.
              </span>
            </div>
          </div>

          <button
            className="danger-button"
            onClick={handleClearAllData}
          >
            <Trash2 size={17} />
            Clear All Data
          </button>
        </div>

        {clearMessage && (
          <p className="settings-error-message">
            <ShieldCheck size={16} />
            {clearMessage}
          </p>
        )}
      </div>
    </section>
  );
}
