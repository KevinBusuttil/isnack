frappe.provide("isnack.quality_hub");

// A taster's Overall %: the stars given on Shape, Colour, Smell, Taste and
// Texture over full marks (5 x 5); a score left blank counts as 0. Shown as
// the scores are picked; the record works it out again on save.
isnack.quality_hub.TASTING_CRITERIA = ["appearance_score", "colour_score", "aroma_score", "taste_score", "texture_score"];
isnack.quality_hub.tasting_overall_percent = (row) => {
    const stars = isnack.quality_hub.TASTING_CRITERIA.map((fieldname) => Number(row[fieldname]) || 0);
    if (!stars.some(Boolean)) return "";
    const full_marks = stars.length * 5;
    return Math.round((stars.reduce((sum, value) => sum + value, 0) / full_marks) * 1000) / 10;
};

// A packaging check's Overall Status: Pass when its four checks are all ticked,
// otherwise Fail. Shown as they are ticked; the check works it out again on
// save (checks_result in qc_packaging_check.py).
isnack.quality_hub.PACKAGING_CHECKS = ["print_quality_ok", "seal_integrity_ok", "label_correct", "artwork_matches"];
isnack.quality_hub.packaging_overall_status = (values) =>
    isnack.quality_hub.PACKAGING_CHECKS.every((fieldname) => Number(values[fieldname])) ? __("Pass") : __("Fail");

// The Metal Detectors used on a factory line (their Factory Lines): those a
// metal detector log on it offers. Every one when no line is picked yet.
isnack.quality_hub.metal_detectors_on_line = (factory_line) =>
    factory_line ? [["Metal Detector Factory Line", "factory_line", "=", factory_line]] : [];

isnack.quality_hub.DIALOG_RECORD_CONFIG = {
    "QC Receiving Record": {
        parent_fields: [
            // ── Section: Record Details ──────────────────────────────────────
            { fieldname: "sb_record", fieldtype: "Section Break", label: __("Record Details") },
            { fieldname: "record_date", fieldtype: "Date", label: __("Record Date"), reqd: 1, default: frappe.datetime.get_today() },
            { fieldname: "shift", fieldtype: "Select", label: __("Shift"), reqd: 1, options: "\nMorning\nAfternoon\nNight" },
            { fieldname: "cb_record", fieldtype: "Column Break" },
            { fieldname: "operator", fieldtype: "Link", label: __("Operator"), options: "Employee", reqd: 1, ignore_user_permissions: 1, ignore_link_validation: 1, only_select: 1 },
            { fieldname: "operator_name", fieldtype: "Data", label: __("Operator Name"), read_only: 1 },
            { fieldname: "qc_inspector", fieldtype: "Link", label: __("QC Inspector"), options: "User", reqd: 1, default: frappe.session.user },
            // ── Section: Supplier & Item ─────────────────────────────────────
            { fieldname: "sb_supply", fieldtype: "Section Break", label: __("Supplier & Item") },
            { fieldname: "supplier", fieldtype: "Link", label: __("Supplier"), options: "Supplier", reqd: 1 },
            { fieldname: "purchase_receipt", fieldtype: "Link", label: __("Purchase Receipt"), options: "Purchase Receipt", reqd: 1 },
            { fieldname: "cb_supply", fieldtype: "Column Break" },
            { fieldname: "item_code", fieldtype: "Link", label: __("Item Code"), options: "Item", reqd: 1 },
            { fieldname: "batch_no", fieldtype: "Link", label: __("Batch No"), options: "Batch", reqd: 1 },
            { fieldname: "qty_received", fieldtype: "Float", label: __("Qty Received"), reqd: 1 },
            // ── Section: Quality Checks ──────────────────────────────────────
            // blank / Yes / No / Not applicable: a blank answer is a check not done, never a pass
            { fieldname: "sb_quality", fieldtype: "Section Break", label: __("Quality Checks") },
            { fieldname: "packaging_intact", fieldtype: "Select", label: __("Packaging Intact"), options: "\nYes\nNo\nNot applicable" },
            { fieldname: "labelling_correct", fieldtype: "Select", label: __("Labelling Correct"), options: "\nYes\nNo\nNot applicable" },
            { fieldname: "foreign_body_check", fieldtype: "Select", label: __("Foreign Body Check"), options: "\nYes\nNo\nNot applicable" },
            { fieldname: "cb_quality_checks", fieldtype: "Column Break" },
            { fieldname: "appearance_acceptable", fieldtype: "Select", label: __("Appearance Acceptable"), options: "\nYes\nNo\nNot applicable" },
            { fieldname: "dimensions_acceptable", fieldtype: "Select", label: __("Dimensions Acceptable"), options: "\nYes\nNo\nNot applicable" },
            { fieldname: "weight_acceptable", fieldtype: "Select", label: __("Weight Acceptable"), options: "\nYes\nNo\nNot applicable" },
            { fieldname: "cb_quality", fieldtype: "Column Break" },
            { fieldname: "arrival_temperature", fieldtype: "Float", label: __("Arrival Temperature (°C)") },
            // ── Section: Documentation & Outcome ────────────────────────────
            { fieldname: "sb_docs", fieldtype: "Section Break", label: __("Documentation & Outcome") },
            { fieldname: "coa_received", fieldtype: "Check", label: __("COA Received") },
            { fieldname: "coa_acceptable", fieldtype: "Check", label: __("COA Acceptable") },
            { fieldname: "spec_sheet_matches", fieldtype: "Check", label: __("Spec Sheet Matches") },
            { fieldname: "vehicle_inspection", fieldtype: "Check", label: __("Vehicle Inspection") },
            { fieldname: "cb_docs", fieldtype: "Column Break" },
            { fieldname: "overall_status", fieldtype: "Select", label: __("Overall Status"), options: "\nAccepted\nConditionally Accepted\nRejected" },
            { fieldname: "remarks", fieldtype: "Small Text", label: __("Remarks") },
        ],
    },
    "QC Puffs Extruder Record": {
        child_table_field: "puffs_readings",
        child_label: __("Readings"),
        child_in_dedicated_section: true,
        min_rows: 1,
        extra_child_tables: [
            {
                child_table_field: "puffs_oven_readings",
                child_label: __("Oven / Slurry Readings"),
                child_in_dedicated_section: true,
                min_rows: 0,
                child_fields: [
                    { fieldname: "time_slot", fieldtype: "Time", label: __("Time Slot") },
                    { fieldname: "oven_temp", fieldtype: "Float", label: __("Oven Temp (°C)") },
                    { fieldname: "belt_speed", fieldtype: "Float", label: __("Belt Speed (Hz)") },
                    { fieldname: "moisture", fieldtype: "Float", label: __("Moisture (%)") },
                    { fieldname: "tank_temp", fieldtype: "Float", label: __("Slurry Tank Temp (°C)") },
                    { fieldname: "motor_speed", fieldtype: "Float", label: __("Mixer Speed (Hz)") },
                    { fieldname: "flavour_speed", fieldtype: "Float", label: __("Flavour Speed (Hz)") },
                ],
            },
        ],
        parent_fields: [
            // ── Section: Record Details ──────────────────────────────────────
            { fieldname: "sb_record", fieldtype: "Section Break", label: __("Record Details") },
            { fieldname: "record_date", fieldtype: "Date", label: __("Record Date"), reqd: 1, default: frappe.datetime.get_today() },
            { fieldname: "shift", fieldtype: "Select", label: __("Shift"), reqd: 1, options: "\nMorning\nAfternoon\nNight" },
            { fieldname: "factory_line", fieldtype: "Link", label: __("Factory Line"), options: "Factory Line", reqd: 1 },
            { fieldname: "work_order", fieldtype: "Link", label: __("Work Order"), options: "Work Order", reqd: 1 },
            { fieldname: "cb_record", fieldtype: "Column Break" },
            { fieldname: "operator", fieldtype: "Link", label: __("Operator"), options: "Employee", reqd: 1, ignore_user_permissions: 1, ignore_link_validation: 1, only_select: 1 },
            { fieldname: "operator_name", fieldtype: "Data", label: __("Operator Name"), read_only: 1 },
            { fieldname: "qc_inspector", fieldtype: "Link", label: __("QC Inspector"), options: "User", reqd: 1, default: frappe.session.user },
            // ── Section: Product & Outcome ───────────────────────────────────
            { fieldname: "sb_product", fieldtype: "Section Break", label: __("Product & Outcome") },
            { fieldname: "product_item", fieldtype: "Link", label: __("Product Item"), options: "Item" },
            { fieldname: "product_material_qty_wasted", fieldtype: "Float", label: __("Product Material Qty Wasted (Kg)"), reqd: 1 },
            { fieldname: "cb_product", fieldtype: "Column Break" },
            { fieldname: "overall_status", fieldtype: "Select", label: __("Overall Status"), options: "\nPass\nFail" },
            { fieldname: "remarks", fieldtype: "Small Text", label: __("Remarks") },
        ],
        child_fields: [
            { fieldname: "time_slot", fieldtype: "Time", label: __("Time Slot") },
            { fieldname: "moisture_corn_content", fieldtype: "Float", label: __("Moisture Corn Content (%)") },
            { fieldname: "start_temp", fieldtype: "Float", label: __("Start Temp (°C)") },
            { fieldname: "motor_speed", fieldtype: "Float", label: __("Motor Speed (Hz)") },
            { fieldname: "feed_motor", fieldtype: "Float", label: __("Feed Motor (Hz)") },
            { fieldname: "cutter_speed", fieldtype: "Float", label: __("Cutter Speed (Hz)") },
        ],
    },
    "QC Rice Extruder Record": {
        child_table_field: "rice_readings",
        child_label: __("Readings"),
        child_in_dedicated_section: true,
        min_rows: 1,
        extra_child_tables: [
            {
                child_table_field: "rice_oven_readings",
                child_label: __("Oven / Slurry Readings"),
                child_in_dedicated_section: true,
                min_rows: 0,
                child_fields: [
                    { fieldname: "time_slot", fieldtype: "Time", label: __("Time Slot") },
                    { fieldname: "oven_temp", fieldtype: "Float", label: __("Oven Temp (°C)") },
                    { fieldname: "belt_speed", fieldtype: "Float", label: __("Belt Speed (Hz)") },
                    { fieldname: "moisture", fieldtype: "Float", label: __("Moisture (%)") },
                    { fieldname: "tank_temp", fieldtype: "Float", label: __("Slurry Tank Temp (°C)") },
                    { fieldname: "motor_speed", fieldtype: "Float", label: __("Mixer Speed (Hz)") },
                    { fieldname: "flavour_speed", fieldtype: "Float", label: __("Flavour Speed (Hz)") },
                ],
            },
        ],
        parent_fields: [
            // ── Section: Record Details ──────────────────────────────────────
            { fieldname: "sb_record", fieldtype: "Section Break", label: __("Record Details") },
            { fieldname: "record_date", fieldtype: "Date", label: __("Record Date"), reqd: 1, default: frappe.datetime.get_today() },
            { fieldname: "shift", fieldtype: "Select", label: __("Shift"), reqd: 1, options: "\nMorning\nAfternoon\nNight" },
            { fieldname: "factory_line", fieldtype: "Link", label: __("Factory Line"), options: "Factory Line", reqd: 1 },
            { fieldname: "work_order", fieldtype: "Link", label: __("Work Order"), options: "Work Order", reqd: 1 },
            { fieldname: "cb_record", fieldtype: "Column Break" },
            { fieldname: "operator", fieldtype: "Link", label: __("Operator"), options: "Employee", reqd: 1, ignore_user_permissions: 1, ignore_link_validation: 1, only_select: 1 },
            { fieldname: "operator_name", fieldtype: "Data", label: __("Operator Name"), read_only: 1 },
            { fieldname: "qc_inspector", fieldtype: "Link", label: __("QC Inspector"), options: "User", reqd: 1, default: frappe.session.user },
            // ── Section: Product & Outcome ───────────────────────────────────
            { fieldname: "sb_product", fieldtype: "Section Break", label: __("Product & Outcome") },
            { fieldname: "product_item", fieldtype: "Link", label: __("Product Item"), options: "Item" },
            { fieldname: "product_material_qty_wasted", fieldtype: "Float", label: __("Product Material Qty Wasted (Kg)"), reqd: 1 },
            { fieldname: "cb_product", fieldtype: "Column Break" },
            { fieldname: "overall_status", fieldtype: "Select", label: __("Overall Status"), options: "\nPass\nFail" },
            { fieldname: "remarks", fieldtype: "Small Text", label: __("Remarks") },
        ],
        child_fields: [
            { fieldname: "time_slot", fieldtype: "Time", label: __("Time Slot") },
            { fieldname: "moisture_corn_content", fieldtype: "Float", label: __("Moisture Rice Content (%)") },
            { fieldname: "start_temp", fieldtype: "Float", label: __("Start Temp (°C)") },
            { fieldname: "motor_speed", fieldtype: "Float", label: __("Motor Speed (Hz)") },
            { fieldname: "feed_motor", fieldtype: "Float", label: __("Feed Motor (Hz)") },
            { fieldname: "cutter_speed", fieldtype: "Float", label: __("Cutter Speed (Hz)") },
        ],
    },
    "QC Frying Line Record": {
        child_table_field: "readings",
        child_label: __("Readings"),
        child_in_dedicated_section: true,
        min_rows: 1,
        parent_fields: [
            // ── Section: Record Details ──────────────────────────────────────
            { fieldname: "sb_record", fieldtype: "Section Break", label: __("Record Details") },
            { fieldname: "record_date", fieldtype: "Date", label: __("Record Date"), reqd: 1, default: frappe.datetime.get_today() },
            { fieldname: "shift", fieldtype: "Select", label: __("Shift"), reqd: 1, options: "\nMorning\nAfternoon\nNight" },
            { fieldname: "factory_line", fieldtype: "Link", label: __("Factory Line"), options: "Factory Line", reqd: 1 },
            { fieldname: "work_order", fieldtype: "Link", label: __("Work Order"), options: "Work Order", reqd: 1 },
            { fieldname: "cb_record", fieldtype: "Column Break" },
            { fieldname: "operator", fieldtype: "Link", label: __("Operator"), options: "Employee", reqd: 1, ignore_user_permissions: 1, ignore_link_validation: 1, only_select: 1 },
            { fieldname: "operator_name", fieldtype: "Data", label: __("Operator Name"), read_only: 1 },
            { fieldname: "qc_inspector", fieldtype: "Link", label: __("QC Inspector"), options: "User", reqd: 1, default: frappe.session.user },
            // ── Section: Product & Outcome ───────────────────────────────────
            { fieldname: "sb_product", fieldtype: "Section Break", label: __("Product & Outcome") },
            { fieldname: "product_item", fieldtype: "Link", label: __("Product Item"), options: "Item" },
            { fieldname: "product_material_qty_wasted", fieldtype: "Float", label: __("Product Material Qty Wasted (Kg)"), reqd: 1 },
            { fieldname: "cb_product", fieldtype: "Column Break" },
            { fieldname: "overall_status", fieldtype: "Select", label: __("Overall Status"), options: "\nPass\nFail" },
            { fieldname: "remarks", fieldtype: "Small Text", label: __("Remarks") },
        ],
        child_fields: [
            { fieldname: "time_slot", fieldtype: "Time", label: __("Time Slot") },
            { fieldname: "oil_temperature", fieldtype: "Float", label: __("Oil Temperature (°C)") },
            { fieldname: "oil_ffa", fieldtype: "Float", label: __("Oil (FFA)") },
            { fieldname: "oil_tpm", fieldtype: "Float", label: __("Oil (TPM)") },
            { fieldname: "oil_pv", fieldtype: "Float", label: __("Oil (PV)") },
            { fieldname: "oil_anv", fieldtype: "Float", label: __("Oil (ANV)") },
            { fieldname: "product_moisture", fieldtype: "Float", label: __("Moisture Content (%)") },
            { fieldname: "oil_change_flag", fieldtype: "Check", label: __("Oil Changed") },
        ],
    },
    "QC Tasting Record": {
        child_table_field: "scores",
        child_label: __("Scores"),
        child_in_dedicated_section: true,
        min_rows: 1,
        // what the stars mean, shown in the Scores toolbar
        child_legend: [
            [1, __("Poor")],
            [2, __("Fair")],
            [3, __("Good")],
            [4, __("Very good")],
            [5, __("Excellent")],
        ],
        parent_fields: [
            // ── Section: Record Details ──────────────────────────────────────
            { fieldname: "sb_record", fieldtype: "Section Break", label: __("Record Details") },
            { fieldname: "record_date", fieldtype: "Date", label: __("Record Date"), reqd: 1, default: frappe.datetime.get_today() },
            { fieldname: "shift", fieldtype: "Select", label: __("Shift"), reqd: 1, options: "\nMorning\nAfternoon\nNight" },
            { fieldname: "factory_line", fieldtype: "Link", label: __("Factory Line"), options: "Factory Line", reqd: 1 },
            { fieldname: "work_order", fieldtype: "Link", label: __("Work Order"), options: "Work Order", reqd: 1 },
            { fieldname: "cb_record", fieldtype: "Column Break" },
            { fieldname: "operator", fieldtype: "Link", label: __("Operator"), options: "Employee", reqd: 1, ignore_user_permissions: 1, ignore_link_validation: 1, only_select: 1 },
            { fieldname: "operator_name", fieldtype: "Data", label: __("Operator Name"), read_only: 1 },
            { fieldname: "qc_inspector", fieldtype: "Link", label: __("QC Inspector"), options: "User", reqd: 1, default: frappe.session.user },
            // ── Section: Product ─────────────────────────────────────────────
            { fieldname: "sb_product", fieldtype: "Section Break", label: __("Product") },
            { fieldname: "batch_no", fieldtype: "Link", label: __("Batch No"), options: "Batch", reqd: 1 },
            // filled from the batch, as on the form
            { fieldname: "item_code", fieldtype: "Link", label: __("Item Code"), options: "Item", read_only: 1, fetch_from: "batch_no.item" },
            { fieldname: "cb_product", fieldtype: "Column Break" },
            { fieldname: "remarks", fieldtype: "Small Text", label: __("Remarks") },
        ],
        child_fields: [
            { fieldname: "taster_name", fieldtype: "Data", label: __("Taster Name") },
            { fieldname: "appearance_score", fieldtype: "Rating", label: __("Shape") },
            { fieldname: "colour_score", fieldtype: "Rating", label: __("Colour") },
            { fieldname: "aroma_score", fieldtype: "Rating", label: __("Smell") },
            { fieldname: "taste_score", fieldtype: "Rating", label: __("Taste") },
            { fieldname: "texture_score", fieldtype: "Rating", label: __("Texture") },
            // worked out from the five scores, not entered
            { fieldname: "overall_percent", fieldtype: "Percent", label: __("Overall %"), read_only: 1, compute: isnack.quality_hub.tasting_overall_percent },
            { fieldname: "comments", fieldtype: "Small Text", label: __("Comments") },
        ],
    },
    "QC Packaging Check": {
        parent_fields: [
            // ── Section: Record Details ──────────────────────────────────────
            { fieldname: "sb_record", fieldtype: "Section Break", label: __("Record Details") },
            { fieldname: "record_date", fieldtype: "Date", label: __("Record Date"), reqd: 1, default: frappe.datetime.get_today() },
            { fieldname: "shift", fieldtype: "Select", label: __("Shift"), reqd: 1, options: "\nMorning\nAfternoon\nNight" },
            { fieldname: "factory_line", fieldtype: "Link", label: __("Factory Line"), options: "Factory Line", reqd: 1 },
            { fieldname: "work_order", fieldtype: "Link", label: __("Work Order"), options: "Work Order", reqd: 1 },
            { fieldname: "cb_record", fieldtype: "Column Break" },
            { fieldname: "operator", fieldtype: "Link", label: __("Operator"), options: "Employee", reqd: 1, ignore_user_permissions: 1, ignore_link_validation: 1, only_select: 1 },
            { fieldname: "operator_name", fieldtype: "Data", label: __("Operator Name"), read_only: 1 },
            { fieldname: "qc_inspector", fieldtype: "Link", label: __("QC Inspector"), options: "User", reqd: 1, default: frappe.session.user },
            // ── Section: Packaging Material & Checks ─────────────────────────
            // (Film Type, Film Batch and the material reconciliation, Qty
            // Issued, Used and Returned, came off the check in 2026-11)
            { fieldname: "sb_packaging", fieldtype: "Section Break", label: __("Packaging Material & Checks") },
            { fieldname: "print_quality_ok", fieldtype: "Check", label: __("Print Quality OK") },
            { fieldname: "seal_integrity_ok", fieldtype: "Check", label: __("Seal Integrity OK") },
            { fieldname: "cb_packaging", fieldtype: "Column Break" },
            { fieldname: "label_correct", fieldtype: "Check", label: __("Packet Label Correct (Best Before / Batch Ref)") },
            { fieldname: "artwork_matches", fieldtype: "Check", label: __("Artwork Matches") },
            // ── Section: Usage & Outcome ─────────────────────────────────────
            { fieldname: "sb_usage", fieldtype: "Section Break", label: __("Usage & Outcome") },
            // the film wasted, in kg (Qty Wasted until 2026-12), and the carton
            // boxes wasted, whole boxes
            { fieldname: "qty_wasted", fieldtype: "Float", label: __("Packing Film Qty Wasted (Kg)"), reqd: 1 },
            { fieldname: "carton_boxes_qty_wasted", fieldtype: "Int", label: __("Carton Boxes Qty Wasted (Units)"), reqd: 1 },
            // worked out from the four checks, not entered (setup_computed_fields)
            {
                fieldname: "overall_status",
                fieldtype: "Data",
                label: __("Overall Status"),
                read_only: 1,
                description: __("Pass when all four checks are ticked, otherwise Fail."),
                compute: isnack.quality_hub.packaging_overall_status,
                compute_from: isnack.quality_hub.PACKAGING_CHECKS,
            },
            { fieldname: "cb_usage", fieldtype: "Column Break" },
            { fieldname: "remarks", fieldtype: "Small Text", label: __("Remarks") },
        ],
    },
    "QC Metal Detector Log": {
        child_table_field: "tests",
        child_label: __("Tests"),
        child_in_dedicated_section: true,
        min_rows: 1,
        parent_fields: [
            // ── Section: Record Details ──────────────────────────────────────
            { fieldname: "sb_record", fieldtype: "Section Break", label: __("Record Details") },
            { fieldname: "record_date", fieldtype: "Date", label: __("Record Date"), reqd: 1, default: frappe.datetime.get_today() },
            { fieldname: "shift", fieldtype: "Select", label: __("Shift"), reqd: 1, options: "\nMorning\nAfternoon\nNight" },
            { fieldname: "factory_line", fieldtype: "Link", label: __("Factory Line"), options: "Factory Line", reqd: 1 },
            { fieldname: "work_order", fieldtype: "Link", label: __("Work Order"), options: "Work Order", reqd: 1 },
            { fieldname: "cb_record", fieldtype: "Column Break" },
            { fieldname: "operator", fieldtype: "Link", label: __("Operator"), options: "Employee", reqd: 1, ignore_user_permissions: 1, ignore_link_validation: 1, only_select: 1 },
            { fieldname: "operator_name", fieldtype: "Data", label: __("Operator Name"), read_only: 1 },
            { fieldname: "qc_inspector", fieldtype: "Link", label: __("QC Inspector"), options: "User", reqd: 1, default: frappe.session.user },
            // ── Section: Equipment ───────────────────────────────────────────
            { fieldname: "sb_equipment", fieldtype: "Section Break", label: __("Equipment") },
            // the detectors used on the Factory Line picked (setup_metal_detector_dialog)
            { fieldname: "metal_detector_id", fieldtype: "Link", label: __("Metal Detector ID"), options: "Metal Detector", reqd: 1 },
            // filled from the Metal Detector picked, as on the form (the
            // Calibration Certificate is kept on the Metal Detector since 2026-11)
            { fieldname: "detector_make_model", fieldtype: "Data", label: __("Make/Model"), read_only: 1, fetch_from: "metal_detector_id.make_model" },
            { fieldname: "last_calibration_date", fieldtype: "Date", label: __("Last Calibration Date"), read_only: 1, fetch_from: "metal_detector_id.last_calibration_date" },
            { fieldname: "next_calibration_date", fieldtype: "Date", label: __("Next Calibration Date"), read_only: 1, fetch_from: "metal_detector_id.next_calibration_date" },
            { fieldname: "cb_equipment", fieldtype: "Column Break" },
            // (the Corrective Action came off in 2026-11)
            { fieldname: "remarks", fieldtype: "Small Text", label: __("Remarks") },
        ],
        // (each test's Sensitivity Setting and Remarks came off in 2026-11)
        child_fields: [
            { fieldname: "test_time", fieldtype: "Time", label: __("Test Time"), reqd: 1 },
            { fieldname: "test_piece_type", fieldtype: "Select", label: __("Test Piece Type"), options: "\nFe\nNon-Fe\nStainless", reqd: 1 },
            // as on the form; a row holding nothing else is not a test
            { fieldname: "test_piece_size_mm", fieldtype: "Float", label: __("Test Piece Size (mm)"), default: 0.2 },
            { fieldname: "detected", fieldtype: "Check", label: __("Detected (Pass)") },
        ],
    },
    "QC Weight Check": {
        child_table_field: "samples",
        child_label: __("Samples"),
        child_in_dedicated_section: true,
        min_rows: 1,
        parent_fields: [
            // ── Section: Record Details ──────────────────────────────────────
            { fieldname: "sb_record", fieldtype: "Section Break", label: __("Record Details") },
            { fieldname: "record_date", fieldtype: "Date", label: __("Record Date"), reqd: 1, default: frappe.datetime.get_today() },
            { fieldname: "shift", fieldtype: "Select", label: __("Shift"), reqd: 1, options: "\nMorning\nAfternoon\nNight" },
            { fieldname: "factory_line", fieldtype: "Link", label: __("Factory Line"), options: "Factory Line", reqd: 1 },
            { fieldname: "work_order", fieldtype: "Link", label: __("Work Order"), options: "Work Order", reqd: 1 },
            { fieldname: "cb_record", fieldtype: "Column Break" },
            { fieldname: "operator", fieldtype: "Link", label: __("Operator"), options: "Employee", reqd: 1, ignore_user_permissions: 1, ignore_link_validation: 1, only_select: 1 },
            { fieldname: "operator_name", fieldtype: "Data", label: __("Operator Name"), read_only: 1 },
            { fieldname: "qc_inspector", fieldtype: "Link", label: __("QC Inspector"), options: "User", reqd: 1, default: frappe.session.user },
            // ── Section: Product ─────────────────────────────────────────────
            // (Product & Limits until the TU1 and TU2 limits came off the
            // check, in 2026-11; the Item Code and Batch No came off after
            // them: the Work Order names the product)
            { fieldname: "sb_product", fieldtype: "Section Break", label: __("Product") },
            { fieldname: "nominal_weight", fieldtype: "Float", label: __("Nominal Weight (g)"), reqd: 1 },
            // (so did the Outcome section, Overall Status and Remarks, and each
            // sample's tare: a sample has a Status and Remarks of its own)
        ],
        // each sample numbered and weighed, both more than 0 (``positive``)
        child_fields: [
            { fieldname: "sample_no", fieldtype: "Int", label: __("Sample No"), reqd: 1, positive: 1 },
            { fieldname: "gross_weight", fieldtype: "Float", label: __("Gross Weight (g)"), reqd: 1, positive: 1 },
            { fieldname: "status", fieldtype: "Select", label: __("Status"), options: "\nPass\nFail", reqd: 1 },
            { fieldname: "remarks", fieldtype: "Small Text", label: __("Remarks") },
        ],
    },
};

// The Packaging and Weight tab's form: a packaging check (QCG) and a weight
// check (QCI) in one. The Record Details they share are asked for once and
// written to both; each record takes the rest of its own dialog's fields
// above, under the headings given here. Either can be unticked, to record the
// other on its own. One save creates both, or neither (create_qc_records).
isnack.quality_hub.PACKAGING_AND_WEIGHT = {
    title: __("New Packaging and Weight Check"),
    records: [
        {
            doctype: "QC Packaging Check",
            toggle: "record_packaging",
            label: __("Packaging Check (QCG)"),
            sections: {
                sb_packaging: {
                    label: __("Packaging Check (QCG)"),
                    description: __("Before starting production and after each change of product: confirm the correct packaging material and label are in use, and the line has been cleared of the previous product's packaging."),
                },
                // the packing film and carton boxes wasted and Remarks, in the same section
                sb_usage: { label: "" },
            },
        },
        {
            doctype: "QC Weight Check",
            toggle: "record_weight",
            label: __("Weight Check (QCI)"),
            sections: {
                sb_product: { label: __("Weight Check (QCI)") },
            },
        },
    ],
};

frappe.pages["quality-hub"].on_page_load = function (wrapper) {
    isnack.quality_hub.page = new isnack.quality_hub.QualityHub(wrapper);
};

isnack.quality_hub.QualityHub = class {
    constructor(wrapper) {
        this.wrapper = $(wrapper);
        this.page = frappe.ui.make_app_page({
            parent: wrapper,
            title: __("Quality Hub"),
            single_column: true,
        });

        this.$main = this.wrapper.find(".layout-main-section");
        this.$main.empty();

        this.active_tab = "monitor";
        this.active_process_sub = "puffs";
        // the factory lines each tab records on (Quality Hub Settings), ready
        // for its dialogs; each dialog loads them again as it opens
        if (isnack.quality_hub_lines) isnack.quality_hub_lines.load();
        this.make_layout();
        this.bind_tabs();
        this.start_clock();
        this.refresh_data(false);
        this.start_polling();
        this.show_tab("monitor");
    }

    make_layout() {
        this.$container = $(`
            <div class="quality-hub-wrapper">
                <div class="qh-header">
                    <div>
                        <div class="qh-header-subtitle qh-header-subtitle-standalone">
                            ${__("Central entry point for all Quality Control records.")}
                        </div>
                    </div>
                    <div class="qh-header-right text-right">
                        <div>
                            <span class="qh-pill qh-pill-live">
                                <i class="fa fa-circle"></i>&nbsp;${__("Live monitoring")}
                            </span>
                        </div>
                        <div class="qh-header-subtitle" data-role="current-time"></div>
                    </div>
                </div>

                <div class="qh-tabs">
                    <button class="qh-tab qh-tab-active" data-tab="monitor">${__("Live Monitor")}</button>
                    <button class="qh-tab" data-tab="receiving">${__("Receiving (QCA)")}</button>
                    <button class="qh-tab" data-tab="process">${__("Process (QCB–QCD)")}</button>
                    <button class="qh-tab" data-tab="tasting">${__("Tasting (QCF)")}</button>
                    <button class="qh-tab" data-tab="pkg_weight">${__("Packaging and Weight Checks (QCG/QCI)")}</button>
                    <button class="qh-tab" data-tab="metal">${__("CCP & Metal (QCH)")}</button>
                    <button class="qh-tab" data-tab="reports">${__("Reports & Trends")}</button>
                </div>

                <!-- TAB: Live Monitor -->
                <div class="qh-tab-content" data-content="monitor">
                    <div class="qh-stat-grid qh-stat-grid-2col">
                        <div class="qh-card qh-card-stat-success">
                            <div class="qh-card-label">${__("Completed last hour")}</div>
                            <div class="qh-card-value" data-role="stat-completed-hour">0</div>
                        </div>
                        <div class="qh-card qh-card-stat-danger">
                            <div class="qh-card-label">${__("Open non-conformances")}</div>
                            <div class="qh-card-value" data-role="stat-nc">0</div>
                        </div>
                    </div>
                    <div class="qh-stat-grid qh-qc-summary-grid" data-role="qc-summary-grid">
                    </div>
                    <div class="qh-layout">
                        <div class="qh-panel">
                            <div class="qh-panel-header">
                                <div class="qh-panel-title qh-panel-title-out-of-range">${__("Recent Out-of-Range Readings")}</div>
                                <span class="qh-badge qh-badge-amber" data-role="badge-out-of-range">
                                    0 ${__("events")}
                                </span>
                            </div>
                            <div data-role="table-out-of-range"></div>
                        </div>
                    </div>
                </div>

                <!-- TAB: Receiving -->
                <div class="qh-tab-content" data-content="receiving" style="display:none">
                    <div class="qh-filter-bar">
                        <input type="date" class="form-control qh-filter-input" data-filter="record_date" placeholder="${__("Date")}">
                        <input type="text" class="form-control qh-filter-input" data-filter="supplier" placeholder="${__("Supplier")}">
                        <select class="form-control qh-filter-input" data-filter="docstatus">
                            <option value="">${__("All Status")}</option>
                            <option value="0">${__("Draft")}</option>
                            <option value="1">${__("Submitted")}</option>
                        </select>
                        <button class="btn btn-sm btn-default qh-filter-apply" data-target="receiving">${__("Filter")}</button>
                        <button class="btn btn-sm btn-primary qh-new-record" data-doctype="QC Receiving Record">
                            <i class="fa fa-plus"></i> ${__("New Record")}
                        </button>
                    </div>
                    <div class="qh-panel">
                        <div data-role="list-receiving"></div>
                    </div>
                </div>

                <!-- TAB: Process Records -->
                <div class="qh-tab-content" data-content="process" style="display:none">
                    <div class="qh-sub-nav">
                        <button class="qh-pill-nav qh-pill-active" data-sub="puffs">${__("Puffs Extruder (QCB)")}</button>
                        <button class="qh-pill-nav" data-sub="rice">${__("Rice Extruder (QCC)")}</button>
                        <button class="qh-pill-nav" data-sub="frying">${__("Frying Line (QCD)")}</button>
                    </div>
                    <div class="qh-filter-bar">
                        <input type="date" class="form-control qh-filter-input" data-filter="record_date" placeholder="${__("Date")}">
                        <input type="text" class="form-control qh-filter-input" data-filter="work_order" placeholder="${__("Work Order")}">
                        <input type="text" class="form-control qh-filter-input" data-filter="factory_line" placeholder="${__("Line")}">
                        <select class="form-control qh-filter-input" data-filter="docstatus">
                            <option value="">${__("All Status")}</option>
                            <option value="0">${__("Draft")}</option>
                            <option value="1">${__("Submitted")}</option>
                        </select>
                        <button class="btn btn-sm btn-default qh-filter-apply" data-target="process">${__("Filter")}</button>
                        <button class="btn btn-sm btn-primary qh-new-record" data-doctype="QC Puffs Extruder Record">
                            <i class="fa fa-plus"></i> ${__("New Record")}
                        </button>
                    </div>
                    <div class="qh-panel">
                        <div data-role="list-process"></div>
                    </div>
                </div>

                <!-- TAB: Tasting -->
                <div class="qh-tab-content" data-content="tasting" style="display:none">
                    <div class="qh-filter-bar">
                        <input type="date" class="form-control qh-filter-input" data-filter="record_date" placeholder="${__("Date")}">
                        <input type="text" class="form-control qh-filter-input" data-filter="factory_line" placeholder="${__("Line")}">
                        <select class="form-control qh-filter-input" data-filter="docstatus">
                            <option value="">${__("All Status")}</option>
                            <option value="0">${__("Draft")}</option>
                            <option value="1">${__("Submitted")}</option>
                        </select>
                        <button class="btn btn-sm btn-default qh-filter-apply" data-target="tasting">${__("Filter")}</button>
                        <button class="btn btn-sm btn-primary qh-new-record" data-doctype="QC Tasting Record">
                            <i class="fa fa-plus"></i> ${__("New Record")}
                        </button>
                    </div>
                    <div class="qh-panel">
                        <div data-role="list-tasting"></div>
                    </div>
                </div>

                <!-- TAB: Packaging & Weight -->
                <div class="qh-tab-content" data-content="pkg_weight" style="display:none">
                    <div class="qh-filter-bar">
                        <input type="date" class="form-control qh-filter-input" data-filter="record_date" placeholder="${__("Date")}">
                        <input type="text" class="form-control qh-filter-input" data-filter="work_order" placeholder="${__("Work Order")}">
                        <select class="form-control qh-filter-input" data-filter="check">
                            <option value="">${__("All Checks")}</option>
                            <option value="QC Packaging Check">${__("Packaging Checks (QCG)")}</option>
                            <option value="QC Weight Check">${__("Weight Checks (QCI)")}</option>
                        </select>
                        <select class="form-control qh-filter-input" data-filter="docstatus">
                            <option value="">${__("All Status")}</option>
                            <option value="0">${__("Draft")}</option>
                            <option value="1">${__("Submitted")}</option>
                        </select>
                        <button class="btn btn-sm btn-default qh-filter-apply" data-target="pkg_weight">${__("Filter")}</button>
                        <button class="btn btn-sm btn-primary qh-new-packaging-and-weight">
                            <i class="fa fa-plus"></i> ${__("New Packaging and Weight Check")}
                        </button>
                    </div>
                    <div class="qh-panel">
                        <div data-role="list-pkg_weight"></div>
                    </div>
                </div>

                <!-- TAB: CCP & Metal Detector -->
                <div class="qh-tab-content" data-content="metal" style="display:none">
                    <div class="qh-ccp-alert" data-role="ccp-alert">
                        <i class="fa fa-shield"></i>
                        <span data-role="ccp-alert-text">${__("Loading CCP status...")}</span>
                    </div>
                    <div class="qh-filter-bar">
                        <input type="date" class="form-control qh-filter-input" data-filter="record_date" placeholder="${__("Date")}">
                        <input type="text" class="form-control qh-filter-input" data-filter="metal_detector_id" placeholder="${__("Detector ID")}">
                        <select class="form-control qh-filter-input" data-filter="docstatus">
                            <option value="">${__("All Status")}</option>
                            <option value="0">${__("Draft")}</option>
                            <option value="1">${__("Submitted")}</option>
                        </select>
                        <button class="btn btn-sm btn-default qh-filter-apply" data-target="metal">${__("Filter")}</button>
                        <button class="btn btn-sm btn-primary qh-new-record" data-doctype="QC Metal Detector Log">
                            <i class="fa fa-plus"></i> ${__("New Record")}
                        </button>
                    </div>
                    <div class="qh-panel">
                        <div data-role="list-metal"></div>
                    </div>
                </div>

                <!-- TAB: Reports & Trends -->
                <div class="qh-tab-content" data-content="reports" style="display:none">
                    <div class="qh-panel" style="margin-bottom:1.2rem">
                        <div class="qh-panel-header">
                            <div class="qh-panel-title">${__("Today's Completion Matrix")}</div>
                            <input type="date" class="form-control" data-role="matrix-date" style="width:auto">
                            <button class="btn btn-sm btn-default" data-role="matrix-refresh">${__("Refresh")}</button>
                        </div>
                        <div data-role="completion-matrix"></div>
                    </div>
                    <div class="qh-panel">
                        <div class="qh-panel-title" style="margin-bottom:0.75rem">${__("Quick Links")}</div>
                        <div class="qh-quick-links">
                            <a class="btn btn-sm btn-default qh-ql-blue qh-quick-link" href="#" data-doctype="QC Receiving Record">${__("Receiving Records")}</a>
                            <a class="btn btn-sm btn-default qh-ql-green qh-quick-link" href="#" data-doctype="QC Puffs Extruder Record">${__("Puffs Extruder")}</a>
                            <a class="btn btn-sm btn-default qh-ql-green qh-quick-link" href="#" data-doctype="QC Rice Extruder Record">${__("Rice Extruder")}</a>
                            <a class="btn btn-sm btn-default qh-ql-green qh-quick-link" href="#" data-doctype="QC Frying Line Record">${__("Frying Line")}</a>
                            <a class="btn btn-sm btn-default qh-ql-violet qh-quick-link" href="#" data-doctype="QC Tasting Record">${__("Tasting Records")}</a>
                            <a class="btn btn-sm btn-default qh-ql-teal qh-quick-link" href="#" data-doctype="QC Packaging Check">${__("Packaging Checks")}</a>
                            <a class="btn btn-sm btn-default qh-ql-amber qh-quick-link" href="#" data-doctype="QC Metal Detector Log">${__("Metal Detector Logs")}</a>
                            <a class="btn btn-sm btn-default qh-ql-amber qh-quick-link" href="#" data-doctype="Metal Detector">${__("Metal Detectors")}</a>
                            <a class="btn btn-sm btn-default qh-ql-teal qh-quick-link" href="#" data-doctype="QC Weight Check">${__("Weight Checks")}</a>
                            <a class="btn btn-sm btn-default qh-ql-blue qh-quick-link" href="#" data-page="quality-explorer">${__("Quality Explorer")}</a>
                            ${frappe.model.can_read("Quality Hub Settings") ? `<a class="btn btn-sm btn-default qh-quick-link" href="#" data-form="Quality Hub Settings">${__("Quality Hub Settings")}</a>` : ""}
                        </div>
                    </div>
                </div>
            </div>
        `).appendTo(this.$main);
    }

    bind_tabs() {
        // Main tabs
        this.$container.on("click", ".qh-tab", (e) => {
            const tab = $(e.currentTarget).data("tab");
            this.show_tab(tab);
        });

        // Process sub-nav pills
        this.$container.on("click", ".qh-pill-nav", (e) => {
            const $btn = $(e.currentTarget);
            $btn.closest(".qh-sub-nav").find(".qh-pill-nav").removeClass("qh-pill-active");
            $btn.addClass("qh-pill-active");

            const sub = $btn.data("sub");
            const tab = this.active_tab;

            if (tab === "process") {
                this.active_process_sub = sub;
                const dtmap = {
                    puffs: "QC Puffs Extruder Record",
                    rice: "QC Rice Extruder Record",
                    frying: "QC Frying Line Record",
                };
                this.$container.find("[data-target='process']").closest(".qh-filter-bar")
                    .find(".qh-new-record").data("doctype", dtmap[sub]);
                this.load_records("process", {});
            }
        });

        // New record buttons
        this.$container.on("click", ".qh-new-record", (e) => {
            const doctype = $(e.currentTarget).data("doctype");
            this.open_new_record(doctype);
        });
        this.$container.on("click", ".qh-new-packaging-and-weight", () => this.open_packaging_and_weight());

        // Quick links
        this.$container.on("click", ".qh-quick-link", (e) => {
            e.preventDefault();
            const $link = $(e.currentTarget);
            const doctype = $link.data("doctype");
            const page = $link.data("page");
            const form = $link.data("form");
            if (doctype) {
                frappe.set_route("List", doctype);
            } else if (form) {
                frappe.set_route("Form", form);
            } else if (page) {
                frappe.set_route(page);
            }
        });

        // Filter apply
        this.$container.on("click", ".qh-filter-apply", (e) => {
            const target = $(e.currentTarget).data("target");
            const filters = this.get_filters(target);
            this.load_records(target, filters);
        });

        // Matrix date / refresh
        this.$container.on("click", "[data-role='matrix-refresh']", () => {
            const date = this.$container.find("[data-role='matrix-date']").val() || frappe.datetime.get_today();
            this.load_completion_matrix(date);
        });
    }

    get_filters(tab) {
        const filters = {};
        this.$container.find(`[data-content="${tab}"] .qh-filter-input`).each(function () {
            const key = $(this).data("filter");
            const val = $(this).val();
            if (val !== "" && val !== undefined && val !== null) {
                filters[key] = val;
            }
        });
        return filters;
    }

    open_new_record(doctype) {
        const config = isnack.quality_hub.DIALOG_RECORD_CONFIG[doctype];
        if (!config) {
            frappe.new_doc(doctype);
            return;
        }

        const tables = this.child_tables(config);
        // a copy of each field per dialog: a control keeps the df it was made
        // from, and the receiving dialog wraps df.onchange, which would
        // otherwise pile up on the shared config, one wrapper per opening
        const fields = config.parent_fields.map((df) => ({ ...df }));
        tables.forEach((table) => fields.push(...this.child_table_fields(table)));

        const dialog = new frappe.ui.Dialog({
            title: __("New {0}", [doctype]),
            size: "extra-large",
            fields,
            primary_action_label: __("Save Draft"),
            primary_action: (values) => this.handle_dialog_save(dialog, doctype, false, values),
        });
        this.keep_required_numbers(dialog);

        dialog.__config = config;
        // per table, its rows as the user edits them
        dialog.__child_rows = {};
        tables.forEach((table) => {
            dialog.__child_rows[table.child_table_field] = this.make_initial_child_rows(table);
        });
        dialog.show();
        dialog.$wrapper.addClass("isn-dialog-theme qh-record-dialog");
        this.empty_cleared_links(dialog);
        this.restrict_factory_line(dialog, [doctype]);
        this.restrict_work_order(dialog);
        this.restrict_operator(dialog);
        this.setup_dialog_specific_behaviour(dialog, doctype);
        this.setup_computed_fields(dialog);
        this.setup_dialog_secondary_action(dialog, doctype);
        tables.forEach((table) => this.render_child_editor(dialog, table));
    }

    /** The Factory Line of a dialog recording ``doctypes``: the lines Quality
     *  Hub Settings gives their tab (every line when it gives none), as the
     *  records' forms offer them; their only line, when there is just one. */
    restrict_factory_line(dialog, doctypes) {
        const lines = isnack.quality_hub_lines;
        const field = dialog.get_field("factory_line");
        // (a desk loaded before the settings came has no lines to give)
        if (!field || !lines) return;
        // a Dialog has no set_query: the Link reads get_query from its control
        field.get_query = () => lines.query(doctypes, field.df);
        lines.load().then(() => {
            const line = lines.only_line(doctypes);
            if (line && !dialog.get_value("factory_line")) dialog.set_value("factory_line", line);
        });
    }

    /** The Work Order offers the Work Orders on the Factory Line picked (every
     *  Work Order before a line is picked), as the records' forms do; one on
     *  another line is taken off. The Product Item, on a Process record,
     *  offers the item the Work Order makes, which picking the Work Order fills
     *  in (Finished Goods items without a Work Order). */
    restrict_work_order(dialog) {
        const lines = isnack.quality_hub_lines;
        const work_order_field = dialog.get_field("work_order");
        const line_field = dialog.get_field("factory_line");
        // (a desk loaded before the Work Order rule came has none to apply)
        if (!work_order_field || !line_field || !lines || !lines.work_order_query) return;
        // a field's value as last set: get_value reads the box as typed, so a
        // line half typed in would read as a line
        const value = (fieldname) => {
            const field = dialog.get_field(fieldname);
            return field ? field.value || "" : undefined;
        };
        const record = {
            get: value,
            set: (fieldname, val) => dialog.set_value(fieldname, val),
            has: (fieldname) => !!dialog.get_field(fieldname),
            // a dialog saved and closed is left as it was
            alive: () => !!dialog.display,
        };
        // a Dialog has no set_query: the Link reads get_query from its control
        work_order_field.get_query = () => lines.work_order_query(value("factory_line"), work_order_field.df);
        const product_field = dialog.get_field("product_item");
        if (product_field) {
            product_field.get_query = () => lines.product_query(value("work_order"), product_field.df);
        }
        // a dialog's Link runs onchange again for the value it holds when the
        // box is left (it has no document to compare with): not a change, and
        // it would fill in again a Product Item just emptied
        const changed = (field) => field.value !== field.last_value;
        const on_line = line_field.df.onchange;
        line_field.df.onchange = (...args) => {
            const result = on_line ? on_line.apply(line_field, args) : undefined;
            if (changed(line_field)) lines.line_changed(record);
            return result;
        };
        const on_work_order = work_order_field.df.onchange;
        work_order_field.df.onchange = (...args) => {
            const result = on_work_order ? on_work_order.apply(work_order_field, args) : undefined;
            if (changed(work_order_field)) lines.work_order_changed(record);
            return result;
        };
    }

    /** The Operator: an Employee, picked by ID or name among those Active, as
     *  on the records' forms (isnack.quality_hub_operator); Operator Name shows
     *  the Employee's name. Not the user signed in: the QC inspector names the
     *  operator whose work was checked. */
    restrict_operator(dialog) {
        const operators = isnack.quality_hub_operator;
        const field = dialog.get_field("operator");
        // (a desk loaded before the Operator came has none to look up)
        if (!field || !operators || !operators.operator_changed) return;
        const record = {
            // the value as last set, not the box as typed
            get: (fieldname) => {
                const other = dialog.get_field(fieldname);
                return other ? other.value || "" : undefined;
            },
            set: (fieldname, value) => dialog.set_value(fieldname, value),
            // a dialog saved and closed is left as it was
            alive: () => !!dialog.display,
            typed: "",
        };
        // a Dialog has no set_query: the Link reads get_query from its control
        field.get_query = () => operators.query();
        // (its arrow opens an Employee the user may not read)
        operators.hide_open_link(field);
        // the Operator last looked up. A dialog's Link runs onchange again for
        // the value it holds when the box is left: not a change. And with no
        // link check it may hold what was typed already when onchange runs, so
        // last_value cannot tell a change from the same value
        let looked_up = field.value || "";
        const on_operator = field.df.onchange;
        field.df.onchange = (...args) => {
            const result = on_operator ? on_operator.apply(field, args) : undefined;
            const value = field.value || "";
            if (value !== looked_up) {
                looked_up = value;
                operators.operator_changed(record);
            }
            return result;
        };
        // emptied by hand after a first pick: the dialog's Link does not see it
        // (see empty_cleared_links), and Operator Name would keep the name
        if (field.$input) {
            field.$input.on("blur", () => {
                if (!field.$input.val() && field.value) field.set_value("");
            });
        }
    }

    /** A Link the dialog fills fields from (``fetch_from``: the Metal Detector,
     *  the tasting's batch), emptied by hand, empties them too. A dialog has no
     *  document: its Link compares what is typed with the value before last,
     *  so emptying it after a first pick goes unseen, and the fields keep the
     *  details of what was picked (Frappe v15). Set it empty, which empties them. */
    empty_cleared_links(dialog) {
        const sources = new Set(dialog.fields.filter((df) => df.fetch_from).map((df) => df.fetch_from.split(".")[0]));
        sources.forEach((fieldname) => {
            const field = dialog.get_field(fieldname);
            if (!field || !field.$input) return;
            field.$input.on("blur", () => {
                if (!field.$input.val()) field.set_value("");
            });
        });
    }

    /** The child tables a dialog edits: the record's own (``child_table_field``),
     *  then any ``extra_child_tables``, each described by the same keys. */
    child_tables(config) {
        return [config, ...(config.extra_child_tables || [])].filter(
            (table) => table.child_table_field && (table.child_fields || []).length
        );
    }

    /** A child table's place in a dialog: its section, if it has one of its
     *  own, and the HTML field its row editor is drawn in. */
    child_table_fields(table) {
        const fields = [];
        if (table.child_in_dedicated_section) {
            fields.push({
                fieldtype: "Section Break",
                fieldname: `section_break_${table.child_table_field}`,
                label: table.child_label,
            });
        }
        fields.push({
            fieldtype: "HTML",
            fieldname: `${table.child_table_field}_editor`,
        });
        return fields;
    }

    /** The Packaging and Weight tab's form (PACKAGING_AND_WEIGHT): which records
     *  to make, the Record Details once, then each record's own sections. */
    open_packaging_and_weight() {
        const form = isnack.quality_hub.PACKAGING_AND_WEIGHT;
        const records = form.records.map((record) => {
            const config = isnack.quality_hub.DIALOG_RECORD_CONFIG[record.doctype];
            return {
                ...record,
                ...this.split_record_details(config),
                config,
                can_create: frappe.model.can_create(record.doctype),
            };
        });
        if (!records.some((record) => record.can_create)) {
            frappe.msgprint(__("You may not create packaging or weight checks."));
            return;
        }

        let dialog;
        const fields = [
            { fieldname: "sb_records", fieldtype: "Section Break", description: __("Untick one to record just the other.") },
        ];
        records.forEach((record, index) => {
            if (index) fields.push({ fieldname: `cb_records_${index}`, fieldtype: "Column Break" });
            // a record the user may not create is left out, and cannot be ticked
            fields.push({
                fieldname: record.toggle,
                fieldtype: "Check",
                label: record.label,
                default: record.can_create ? 1 : 0,
                read_only: record.can_create ? 0 : 1,
                onchange: () => this.toggle_combined_record(dialog, records, record),
            });
        });
        // the Record Details are the same fields on both records: asked for once
        fields.push(...records[0].details.map((df) => ({ ...df })));
        records.forEach((record) => {
            fields.push(...record.own.map((df) => ({ ...df, ...(record.sections[df.fieldname] || {}) })));
            this.child_tables(record.config).forEach((table) => fields.push(...this.child_table_fields(table)));
        });

        dialog = new frappe.ui.Dialog({
            title: form.title,
            size: "extra-large",
            fields,
            primary_action_label: __("Save Draft"),
            primary_action: (values) => this.handle_combined_save(dialog, records, false, values),
        });
        this.keep_required_numbers(dialog);
        dialog.__child_rows = {};
        records.forEach((record) => {
            this.child_tables(record.config).forEach((table) => {
                dialog.__child_rows[table.child_table_field] = this.make_initial_child_rows(table);
            });
        });
        dialog.show();
        dialog.$wrapper.addClass("isn-dialog-theme qh-record-dialog");
        dialog.get_secondary_btn()
            .removeClass("hide")
            .text(__("Save & Submit"))
            .off("click")
            .on("click", () => this.handle_combined_save(dialog, records, true));
        records.forEach((record) => {
            this.child_tables(record.config).forEach((table) => this.render_child_editor(dialog, table));
            if (!record.can_create) this.toggle_combined_record(dialog, records, record);
        });
        // the Record Details are both checks': a line both may be on
        this.restrict_factory_line(dialog, records.map((record) => record.doctype));
        this.restrict_work_order(dialog);
        this.restrict_operator(dialog);
        this.setup_computed_fields(dialog);
    }

    /** A field with ``compute`` (the packaging check's Overall Status) is
     *  worked out from the fields in its ``compute_from``, not entered: shown
     *  when the dialog opens and again as they change. Not sent: the record
     *  works it out on save. */
    setup_computed_fields(dialog) {
        const computed = dialog.fields.filter((df) => df.compute);
        const update = (df) => {
            const values = Object.fromEntries((df.compute_from || []).map((fieldname) => [fieldname, dialog.get_value(fieldname)]));
            const value = df.compute(values);
            if (dialog.get_value(df.fieldname) !== value) dialog.set_value(df.fieldname, value);
        };
        computed.forEach((df) => {
            (df.compute_from || []).forEach((fieldname) => {
                const field = dialog.get_field(fieldname);
                if (!field) return;
                const on_change = field.df.onchange;
                field.df.onchange = (...args) => {
                    if (on_change) on_change.apply(field, args);
                    update(df);
                };
            });
            update(df);
        });
    }

    /** A dialog config's Record Details (its first section) and the rest. */
    split_record_details(config) {
        const end = config.parent_fields.findIndex((df, index) => index && df.fieldtype === "Section Break");
        return { details: config.parent_fields.slice(0, end), own: config.parent_fields.slice(end) };
    }

    /** Show a record's sections, or (unticked) hide them and stop asking for
     *  their required fields: a dialog asks for a required field even hidden.
     *  One of the two stays ticked. */
    toggle_combined_record(dialog, records, record) {
        const on = !!dialog.get_value(record.toggle);
        if (!on && !records.some((other) => dialog.get_value(other.toggle))) {
            frappe.show_alert({ message: __("Tick the Packaging Check, the Weight Check or both."), indicator: "orange" });
            dialog.set_value(record.toggle, 1);
            return;
        }
        record.own.forEach((df) => {
            if (df.fieldtype === "Section Break") {
                dialog.set_df_property(df.fieldname, "hidden", on ? 0 : 1);
            } else if (df.reqd) {
                this.set_dialog_df_property(dialog, df.fieldname, "reqd", on ? 1 : 0);
            }
        });
        this.child_tables(record.config).forEach((table) => {
            dialog.set_df_property(`section_break_${table.child_table_field}`, "hidden", on ? 0 : 1);
        });
    }

    /** A dialog redraws a field it has no document for as ``value || null``,
     *  so a 0 entered in it is lost: when its property changes, and when
     *  get_values reads it while it is required (a dialog redraws a required
     *  field without a value as it reads it, and 0 counts as none there; see
     *  keep_required_numbers). */
    set_dialog_df_property(dialog, fieldname, prop, value) {
        const field = dialog.get_field(fieldname);
        const kept = field.get_value ? field.get_value() : null;
        dialog.set_df_property(fieldname, prop, value);
        if (kept === 0) field.set_input(0);
    }

    /** Draw again, after each read of the dialog's values (a refused read
     *  too), the number each required field held: get_values redraws a
     *  required field as empty when what its box holds is not yet its value,
     *  a 0 (which counts as none there) or a figure typed and saved with
     *  Enter (Frappe saves on the keypress, before the box's change event).
     *  A save refused for another field (no Shift, say) would otherwise lose
     *  the waste figure and then ask for it. Wraps the dialog's own
     *  get_values, which its Save Draft button and Enter call too. */
    keep_required_numbers(dialog) {
        const get_values = dialog.get_values.bind(dialog);
        dialog.get_values = (...args) => {
            const held = Object.values(dialog.fields_dict)
                .filter((field) => field.df.reqd && field.get_value && field.set_input)
                .map((field) => [field, field.get_value()])
                .filter(([, value]) => Number.isFinite(value));
            const values = get_values(...args);
            held.forEach(([field, value]) => {
                if (field.value !== value) field.set_input(value);
            });
            return values;
        };
    }

    /** The dialog's values, once: those its primary button already read, or
     *  read now. A required field's number stays drawn either way
     *  (keep_required_numbers), so a save refused with a message can be made
     *  again as it is. */
    read_dialog_values(dialog, values) {
        return values || dialog.get_values();
    }

    /** Save the ticked records of the Packaging and Weight form together: the
     *  Record Details once, each record's own fields and rows to it alone. */
    handle_combined_save(dialog, records, submit, values) {
        values = this.read_dialog_values(dialog, values);
        if (!values) return;

        const chosen = records.filter((record) => values[record.toggle]);
        if (!chosen.length) {
            frappe.msgprint(__("Tick the Packaging Check, the Weight Check or both."));
            return;
        }
        const pick = (fields) => {
            const picked = {};
            fields.forEach((df) => {
                // a computed field is worked out on save, not sent
                if (df.fieldname in values && !df.compute) picked[df.fieldname] = values[df.fieldname];
            });
            return picked;
        };
        const details = pick(records[0].details);
        const payloads = [];
        for (const record of chosen) {
            const payload = pick(record.own);
            if (!this.add_child_rows(dialog, record.config, payload)) return;
            payloads.push({ doctype: record.doctype, payload });
        }

        const action_label = submit ? __("Saving and submitting") : __("Saving");
        frappe.call({
            method: "isnack.isnack.page.quality_hub.quality_hub.create_qc_records",
            freeze: true,
            freeze_message: `${action_label}...`,
            args: { details, records: payloads, submit: submit ? 1 : 0 },
            callback: (r) => {
                if (!r.message) return;

                dialog.hide();
                // the checks saved show in the list: a Check filter that
                // would hide one of them is cleared
                const $check = this.$container.find("[data-content='pkg_weight'] [data-filter='check']");
                if ($check.val() && r.message.some((record) => record.doctype !== $check.val())) $check.val("");
                this.reload_active_tab_records();
                const names = r.message.map((record) => record.name);
                frappe.show_alert({
                    message: names.length > 1 ? __("{0} and {1} created", names) : __("{0} created", names),
                    indicator: submit ? "green" : "blue",
                });
            },
        });
    }

    /** The Batch No of a tasting: a finished good's batch, of the one the Work
     *  Order makes when it makes one, as on the record's form; a batch of
     *  another product is taken off when the Work Order is picked
     *  (isnack.quality_hub_lines). */
    setup_tasting_batch(dialog) {
        const lines = isnack.quality_hub_lines;
        const batch_field = dialog.get_field("batch_no");
        const work_order_field = dialog.get_field("work_order");
        // (a desk loaded before the tasting's batch rule came has none to apply)
        if (!batch_field || !work_order_field || !lines || !lines.tasting_batch_query) return;
        // a field's value as last set, not the box as typed
        const value = (fieldname) => {
            const field = dialog.get_field(fieldname);
            return field ? field.value || "" : undefined;
        };
        const record = {
            get: value,
            set: (fieldname, val) => dialog.set_value(fieldname, val),
            has: (fieldname) => !!dialog.get_field(fieldname),
            // a dialog saved and closed is left as it was
            alive: () => !!dialog.display,
        };
        // a Dialog has no set_query: the Link reads get_query from its control
        batch_field.get_query = () => lines.tasting_batch_query(value("work_order"), batch_field.df);
        const on_work_order = work_order_field.df.onchange;
        work_order_field.df.onchange = (...args) => {
            const result = on_work_order ? on_work_order.apply(work_order_field, args) : undefined;
            lines.tasting_work_order_changed(record);
            return result;
        };
    }

    setup_dialog_specific_behaviour(dialog, doctype) {
        if (doctype === "QC Metal Detector Log") this.setup_metal_detector_dialog(dialog);
        if (doctype === "QC Tasting Record") {
            this.setup_tasting_batch(dialog);
            return;
        }
        if (doctype !== "QC Receiving Record") return;

        // A Dialog has no set_query (only a form does): a Link control reads
        // its query from get_query, so set that on the control itself.
        const set_query = (fieldname, get_query) => {
            const field = dialog.get_field(fieldname);
            if (field) field.get_query = get_query;
        };

        // Filter purchase_receipt by selected supplier
        set_query("purchase_receipt", () => {
            const supplier = dialog.get_value("supplier");
            const filters = { docstatus: 1 };
            if (supplier) filters.supplier = supplier;
            return { filters };
        });

        // Filter item_code to items contained in the selected purchase receipt
        set_query("item_code", () => {
            const purchase_receipt = dialog.get_value("purchase_receipt");
            if (!purchase_receipt) return {};
            return {
                query: "isnack.isnack.page.quality_hub.quality_hub.get_items_for_purchase_receipt",
                filters: { purchase_receipt },
            };
        });

        // Filter batch_no by selected item (and purchase receipt when available)
        set_query("batch_no", () => {
            const purchase_receipt = dialog.get_value("purchase_receipt");
            const item_code = dialog.get_value("item_code");
            if (purchase_receipt) {
                return {
                    query: "isnack.isnack.page.quality_hub.quality_hub.get_batches_for_receiving",
                    filters: { purchase_receipt, item_code: item_code || "" },
                };
            }
            const filters = {};
            if (item_code) filters.item = item_code;
            return { filters };
        });

        // When supplier changes: clear purchase_receipt, item_code, batch_no
        const supplier_field = dialog.get_field("supplier");
        if (supplier_field && supplier_field.df) {
            const orig = supplier_field.df.onchange;
            supplier_field.df.onchange = (...args) => {
                const result = orig ? orig.apply(supplier_field, args) : undefined;
                dialog.set_value("purchase_receipt", "");
                dialog.set_value("item_code", "");
                dialog.set_value("batch_no", "");
                return result;
            };
        }

        // When purchase_receipt changes: clear item_code and batch_no
        const pr_field = dialog.get_field("purchase_receipt");
        if (pr_field && pr_field.df) {
            const orig = pr_field.df.onchange;
            pr_field.df.onchange = (...args) => {
                const result = orig ? orig.apply(pr_field, args) : undefined;
                dialog.set_value("item_code", "");
                dialog.set_value("batch_no", "");
                return result;
            };
        }

        // When item_code changes: clear batch_no
        const item_field = dialog.get_field("item_code");
        if (item_field && item_field.df) {
            const orig = item_field.df.onchange;
            item_field.df.onchange = (...args) => {
                const result = orig ? orig.apply(item_field, args) : undefined;
                dialog.set_value("batch_no", "");
                return result;
            };
        }
    }

    /** The Metal Detector ID offers the detectors used on the Factory Line
     *  picked, as the form does; a detector picked that is not used on a line
     *  picked afterwards is taken off. The log refuses one not used on its
     *  line (a Link takes any detector typed in full). */
    setup_metal_detector_dialog(dialog) {
        const detector_field = dialog.get_field("metal_detector_id");
        const line_field = dialog.get_field("factory_line");
        if (!detector_field || !line_field) return;
        // a Dialog has no set_query: the Link reads get_query from its control
        // (no line yet: every detector, and no empty "Filters applied for" under them)
        detector_field.get_query = () => {
            const factory_line = dialog.get_value("factory_line");
            return factory_line ? { filters: isnack.quality_hub.metal_detectors_on_line(factory_line) } : {};
        };
        const orig = line_field.df.onchange;
        line_field.df.onchange = (...args) => {
            const result = orig ? orig.apply(line_field, args) : undefined;
            this.drop_detector_off_line(dialog);
            return result;
        };
    }

    drop_detector_off_line(dialog) {
        const metal_detector_id = dialog.get_value("metal_detector_id");
        const factory_line = dialog.get_value("factory_line");
        if (!metal_detector_id || !factory_line) return;
        frappe.db
            .get_list("Metal Detector", {
                filters: [["name", "=", metal_detector_id], ...isnack.quality_hub.metal_detectors_on_line(factory_line)],
                limit: 1,
            })
            .then((on_line) => {
                // used on it, or the line or detector changed again meanwhile
                if (
                    on_line.length ||
                    dialog.get_value("factory_line") !== factory_line ||
                    dialog.get_value("metal_detector_id") !== metal_detector_id
                ) {
                    return;
                }
                dialog.set_value("metal_detector_id", "");
                frappe.show_alert({
                    message: __("{0} is not used on {1}: pick a metal detector on that line.", [metal_detector_id, factory_line]),
                    indicator: "orange",
                });
            });
    }

    setup_dialog_secondary_action(dialog, doctype) {
        const $secondary = dialog.get_secondary_btn();
        $secondary
            .removeClass("hide")
            .text(__("Save & Submit"))
            .off("click")
            .on("click", () => this.handle_dialog_save(dialog, doctype, true));
    }

    handle_dialog_save(dialog, doctype, submit, values) {
        values = this.read_dialog_values(dialog, values);
        if (!values) return;

        const payload = { ...values };
        // worked out on save, not sent
        dialog.fields.filter((df) => df.compute).forEach((df) => delete payload[df.fieldname]);
        if (!this.add_child_rows(dialog, dialog.__config, payload)) return;

        this.save_dialog_record({ dialog, doctype, payload, submit });
    }

    /** Put the rows of ``config``'s tables in ``payload``. False, once it has
     *  said why, when a table needs a row or a row a value. */
    add_child_rows(dialog, config, payload) {
        for (const table of this.child_tables(config)) {
            const child_rows = this.get_non_empty_child_rows(dialog, table);
            if (!child_rows.length && (table.min_rows ?? 1) > 0) {
                frappe.msgprint(__("Add at least one row in {0}.", [table.child_label]));
                return false;
            }
            const missing = this.missing_child_values(dialog, table);
            if (missing.length) {
                frappe.msgprint(missing.map(({ label, rows }) =>
                    __("{0} is required in {1} (row {2}).", [label, table.child_label, rows.join(", ")])
                ).join("<br>"));
                return false;
            }
            const not_positive = this.not_positive_child_values(dialog, table);
            if (not_positive.length) {
                frappe.msgprint(not_positive.map(({ label, rows }) =>
                    __("{0} must be more than 0 in {1} (row {2}).", [label, table.child_label, rows.join(", ")])
                ).join("<br>"));
                return false;
            }
            payload[table.child_table_field] = child_rows;
        }
        return true;
    }

    save_dialog_record({ dialog, doctype, payload, submit }) {
        const action_label = submit ? __("Saving and submitting") : __("Saving");
        frappe.call({
            method: "isnack.isnack.page.quality_hub.quality_hub.create_qc_record",
            freeze: true,
            freeze_message: `${action_label}...`,
            args: {
                doctype,
                payload,
                submit: submit ? 1 : 0,
            },
            callback: (r) => {
                if (!r.message) return;

                dialog.hide();
                this.reload_active_tab_records();
                frappe.show_alert({
                    message: __("{0} created", [r.message.name]),
                    indicator: submit ? "green" : "blue",
                });
            },
        });
    }

    reload_active_tab_records() {
        if (this.active_tab === "receiving") {
            this.load_records("receiving", this.get_filters("receiving"));
        } else if (this.active_tab === "process") {
            this.load_records("process", this.get_filters("process"));
        } else if (this.active_tab === "tasting") {
            this.load_records("tasting", this.get_filters("tasting"));
        } else if (this.active_tab === "pkg_weight") {
            this.load_records("pkg_weight", this.get_filters("pkg_weight"));
        } else if (this.active_tab === "metal") {
            this.load_metal_tab();
        }
        this.refresh_data(false);
    }

    make_initial_child_rows(table) {
        const rows = [];
        const row_count = Math.max(table.min_rows || 1, 1);
        for (let index = 0; index < row_count; index++) {
            rows.push(this.make_empty_child_row(table));
        }
        return rows;
    }

    make_empty_child_row(table) {
        const row = {};
        (table.child_fields || []).forEach((field) => {
            if (field.default !== undefined) {
                row[field.fieldname] =
                    typeof field.default === "function" ? field.default() : field.default;
            } else {
                row[field.fieldname] = field.fieldtype === "Check" ? 0 : "";
            }
        });
        return row;
    }

    render_child_editor(dialog, table) {
        const $wrapper = $(dialog.get_field(`${table.child_table_field}_editor`).wrapper);
        const rows = dialog.__child_rows[table.child_table_field];
        const headers = (table.child_fields || [])
            .map((field) => {
                const reqd = field.reqd ? `<span class="qh-child-reqd" title="${frappe.utils.escape_html(__("Required"))}">*</span>` : "";
                return `<th>${frappe.utils.escape_html(field.label)}${reqd}</th>`;
            })
            .join("");
        const row_html = rows
            .map((row, index) => {
                const cells = table.child_fields
                    .map((field) => {
                        const value = field.compute ? field.compute(row) : row[field.fieldname];
                        return `<td>${this.render_child_input(field, value, index)}</td>`;
                    })
                    .join("");

                return `
                    <tr data-row-index="${index}">
                        ${cells}
                        <td class="qh-child-row-actions">
                            <button type="button" class="btn btn-xs btn-default qh-child-duplicate" data-row-index="${index}">
                                <i class="fa fa-copy"></i>
                            </button>
                            <button type="button" class="btn btn-xs btn-default qh-child-delete" data-row-index="${index}">
                                <i class="fa fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
            })
            .join("");

        $wrapper.html(`
            <div class="qh-child-editor">
                <div class="qh-child-toolbar">
                    <div class="qh-child-toolbar-label">${frappe.utils.escape_html(table.child_label)}</div>
                    ${this.render_child_legend(table)}
                    <button type="button" class="btn btn-sm btn-default qh-child-add">
                        <i class="fa fa-plus"></i> ${__("Add Row")}
                    </button>
                </div>
                <div class="qh-child-table-wrap">
                    <table class="qh-table qh-child-table">
                        <thead>
                            <tr>
                                ${headers}
                                <th>${__("Actions")}</th>
                            </tr>
                        </thead>
                        <tbody>${row_html}</tbody>
                    </table>
                </div>
            </div>
        `);

        $wrapper.find(".qh-child-add").on("click", () => {
            rows.push(this.make_empty_child_row(table));
            this.render_child_editor(dialog, table);
        });

        $wrapper.find(".qh-child-delete").on("click", (e) => {
            const index = Number($(e.currentTarget).data("row-index"));
            // an optional table (min_rows 0) can be emptied, as it may be saved empty
            if (rows.length <= (table.min_rows ?? 1)) {
                frappe.show_alert({
                    message: __("Minimum row count reached. Row cleared instead."),
                    indicator: "orange",
                });
                rows[index] = this.make_empty_child_row(table);
            } else {
                rows.splice(index, 1);
            }
            this.render_child_editor(dialog, table);
        });

        $wrapper.find(".qh-child-duplicate").on("click", (e) => {
            const index = Number($(e.currentTarget).data("row-index"));
            const cloned_row = JSON.parse(JSON.stringify(rows[index]));
            rows.splice(index + 1, 0, cloned_row);
            this.render_child_editor(dialog, table);
        });

        $wrapper.find(".qh-child-input").on("input change", (e) => {
            const $input = $(e.currentTarget);
            const row_index = Number($input.data("row-index"));
            const fieldname = $input.data("fieldname");
            const field = table.child_fields.find((item) => item.fieldname === fieldname);
            if (!field) return;
            rows[row_index][fieldname] = this.get_input_value($input, field);
            // columns worked out from the others follow at once
            table.child_fields
                .filter((item) => item.compute)
                .forEach((item) => {
                    $wrapper
                        .find(`.qh-child-computed[data-row-index="${row_index}"][data-fieldname="${item.fieldname}"]`)
                        .text(this.format_computed(item, item.compute(rows[row_index])));
                });
        });
    }

    /** A row of what each score means (``child_legend``: [[value, label], ...]),
     *  coloured from the lowest to the highest. */
    render_child_legend(table) {
        if (!(table.child_legend || []).length) return "";
        const items = table.child_legend
            .map(([value, label], index) => `
                <span class="qh-legend-item qh-legend-${index + 1}">
                    <span class="qh-legend-value">${frappe.utils.escape_html(String(value))}</span>
                    ${frappe.utils.escape_html(label)}
                </span>`)
            .join("");
        return `<div class="qh-child-legend" role="note" aria-label="${frappe.utils.escape_html(__("Score guide"))}">${items}</div>`;
    }

    format_computed(field, value) {
        if (value === "" || value === null || value === undefined) return "–";
        return field.fieldtype === "Percent" ? `${value}%` : `${value}`;
    }

    render_child_input(field, value, row_index) {
        const escaped_fieldname = frappe.utils.escape_html(field.fieldname);
        const escaped_label = frappe.utils.escape_html(field.label);

        if (field.compute) {
            return `
                <span
                    class="qh-child-computed"
                    data-row-index="${row_index}"
                    data-fieldname="${escaped_fieldname}">${frappe.utils.escape_html(this.format_computed(field, value))}</span>
            `;
        }

        if (field.fieldtype === "Check") {
            return `
                <label class="qh-child-check">
                    <input
                        type="checkbox"
                        class="qh-child-input"
                        data-row-index="${row_index}"
                        data-fieldname="${escaped_fieldname}"
                        ${value ? "checked" : ""}
                    />
                    <span>${escaped_label}</span>
                </label>
            `;
        }

        if (field.fieldtype === "Select" || field.fieldtype === "Rating") {
            const options = field.fieldtype === "Rating"
                ? ["", "1", "2", "3", "4", "5"]
                : (field.options || "").split("\n");
            const options_html = options
                .map((option) => {
                    const current_value =
                        value === null || value === undefined ? "" : `${value}`;
                    const selected = `${option}` === current_value ? "selected" : "";
                    const is_placeholder_option = option === "";
                    const option_label = is_placeholder_option ? __("Select") : option;
                    return `<option value="${frappe.utils.escape_html(option)}" ${selected}>${frappe.utils.escape_html(option_label)}</option>`;
                })
                .join("");

            return `
                <select
                    class="form-control qh-child-input"
                    data-row-index="${row_index}"
                    data-fieldname="${escaped_fieldname}">
                    ${options_html}
                </select>
            `;
        }

        if (field.fieldtype === "Small Text") {
            return `
                <textarea
                    class="form-control qh-child-input qh-child-textarea"
                    data-row-index="${row_index}"
                    data-fieldname="${escaped_fieldname}"
                    rows="2"
                    placeholder="${escaped_label}">${frappe.utils.escape_html(value || "")}</textarea>
            `;
        }

        const type_map = {
            Int: "number",
            Float: "number",
            Time: "time",
            Date: "date",
        };
        const input_type = type_map[field.fieldtype] || "text";
        const step_attr = field.fieldtype === "Float" ? 'step="any"' : "";
        const min_attr = field.fieldtype === "Int" && field.positive ? 'min="1"' : "";
        // as a string: escape_html draws any falsy value, a 0 among them, as nothing
        const display_value = value === null || value === undefined ? "" : value;

        return `
            <input
                type="${input_type}"
                class="form-control qh-child-input"
                data-row-index="${row_index}"
                data-fieldname="${escaped_fieldname}"
                placeholder="${escaped_label}"
                value="${frappe.utils.escape_html(String(display_value))}"
                ${step_attr}
                ${min_attr}
            />
        `;
    }

    get_input_value($input, field) {
        if (field.fieldtype === "Check") {
            return $input.is(":checked") ? 1 : 0;
        }

        const value = $input.val();
        if (value === "" || value === null || value === undefined) {
            return "";
        }

        if (field.fieldtype === "Int") {
            const parsed = parseInt(value, 10);
            return Number.isNaN(parsed) ? "" : parsed;
        }

        if (field.fieldtype === "Float" || field.fieldtype === "Rating") {
            return Number(value);
        }

        return value;
    }

    get_non_empty_child_rows(dialog, table) {
        // a column worked out from the others is the server's to work out
        const entered = table.child_fields.filter((field) => !field.compute);
        return (dialog.__child_rows[table.child_table_field] || [])
            .filter((row) => this.child_row_entered(row, entered))
            .map((row) => {
                const clean_row = {};
                entered.forEach((field) => {
                    clean_row[field.fieldname] = field.fieldtype === "Rating"
                        ? this.rating_fraction(row[field.fieldname], field)
                        : row[field.fieldname];
                });
                return clean_row;
            });
    }

    /** The dialog picks a Rating in stars (1-5); Frappe stores the fraction of
     *  stars given (4 of 5 is 0.8) and clamps anything above 1 on save. */
    rating_fraction(stars, field) {
        if (stars === "" || stars === null || stars === undefined) return "";
        return Number(stars) / (Number(field.options) || 5);
    }

    /** The required columns (``reqd``) left blank in a row that has values:
     *  [{label, rows}], rows numbered as the editor shows them. */
    missing_child_values(dialog, table) {
        const entered = table.child_fields.filter((field) => !field.compute);
        const rows = dialog.__child_rows[table.child_table_field] || [];
        return entered
            .filter((field) => field.reqd)
            .map((field) => ({
                label: field.label,
                rows: rows
                    .map((row, index) => (this.child_row_entered(row, entered) && !this.child_row_has_values(row, [field]) ? index + 1 : null))
                    .filter(Boolean),
            }))
            .filter(({ rows: missing_rows }) => missing_rows.length);
    }

    /** The columns that must be more than 0 (``positive``) holding 0 or less
     *  in a row that has values: [{label, rows}], as missing_child_values. The
     *  server says so too, but numbers the rows it keeps, not the editor's. */
    not_positive_child_values(dialog, table) {
        const entered = table.child_fields.filter((field) => !field.compute);
        const rows = dialog.__child_rows[table.child_table_field] || [];
        return entered
            .filter((field) => field.positive)
            .map((field) => ({
                label: field.label,
                rows: rows
                    .map((row, index) => (
                        this.child_row_entered(row, entered) && this.child_row_has_values(row, [field]) && !(Number(row[field.fieldname]) > 0)
                            ? index + 1
                            : null
                    ))
                    .filter(Boolean),
            }))
            .filter(({ rows: wrong_rows }) => wrong_rows.length);
    }

    /** Whether the user entered a row: a value in it other than a column's
     *  default. A new row holds the defaults (make_empty_child_row): with
     *  nothing else, it is left out, as an empty one is. */
    child_row_entered(row, fields) {
        return this.child_row_has_values(row, fields.filter((field) => {
            if (field.default === undefined) return true;
            const value = typeof field.default === "function" ? field.default() : field.default;
            return row[field.fieldname] !== value;
        }));
    }

    child_row_has_values(row, fields) {
        return fields.some((field) => {
            const value = row[field.fieldname];
            if (field.fieldtype === "Check") {
                return !!value;
            }
            return value !== "" && value !== null && value !== undefined;
        });
    }

    show_tab(tab) {
        this.active_tab = tab;
        this.$container.find(".qh-tab").removeClass("qh-tab-active");
        this.$container.find(`.qh-tab[data-tab="${tab}"]`).addClass("qh-tab-active");
        this.$container.find(".qh-tab-content").hide();
        this.$container.find(`[data-content="${tab}"]`).show();

        // Lazy-load data when switching to a tab
        if (tab === "receiving") {
            this.load_records("receiving", {});
        } else if (tab === "process") {
            this.load_records("process", {});
        } else if (tab === "tasting") {
            this.load_records("tasting", {});
        } else if (tab === "pkg_weight") {
            // as the filter bar shows it: its Check stands in for the pills
            // the tab had, which kept their choice from one visit to the next
            this.load_records("pkg_weight", this.get_filters("pkg_weight"));
        } else if (tab === "metal") {
            this.load_metal_tab();
        } else if (tab === "reports") {
            this.load_completion_matrix(frappe.datetime.get_today());
        }
    }

    load_records(tab, filters) {
        if (tab === "pkg_weight") {
            // the packaging checks and the weight checks, in one list
            frappe.call({
                method: "isnack.isnack.page.quality_hub.quality_hub.get_packaging_and_weight_records",
                args: { filters, limit: 50 },
                callback: (r) => this.render_record_list(tab, null, r.message || []),
            });
            return;
        }

        const dtmap = {
            receiving: "QC Receiving Record",
            process: {
                puffs: "QC Puffs Extruder Record",
                rice: "QC Rice Extruder Record",
                frying: "QC Frying Line Record",
            },
            tasting: "QC Tasting Record",
            metal: "QC Metal Detector Log",
        };

        let doctype;
        if (tab === "process") {
            const sub = this.active_process_sub || "puffs";
            doctype = dtmap.process[sub];
        } else {
            doctype = dtmap[tab];
        }

        if (!doctype) return;

        frappe.call({
            method: "isnack.isnack.page.quality_hub.quality_hub.get_qc_records",
            args: { doctype, filters, limit: 50 },
            callback: (r) => {
                const records = r.message || [];
                this.render_record_list(tab, doctype, records);
            },
        });
    }

    /** ``records`` of ``doctype``, or each of its own ``doctype`` (the
     *  Packaging and Weight tab's list, with a Check column). */
    render_record_list(tab, doctype, records) {
        const $target = this.$container.find(`[data-role="list-${tab}"]`);

        if (!records.length) {
            $target.html(`<div class="text-muted small" style="padding:1rem">${__("No records found.")}</div>`);
            return;
        }

        // a receiving record belongs to a delivery, not to a line
        const context_cols = tab === "receiving"
            ? [
                { key: "supplier", label: __("Supplier") },
                { key: "item_code", label: __("Item") },
                { key: "batch_no", label: __("Batch") },
            ]
            : [{ key: "factory_line", label: __("Line") }];
        const check_cols = tab === "pkg_weight" ? [{ key: "doctype", label: __("Check") }] : [];
        const check_labels = {};
        isnack.quality_hub.PACKAGING_AND_WEIGHT.records.forEach((record) => {
            check_labels[record.doctype] = record.label;
        });
        const cols = [
            { key: "name", label: __("Name") },
            ...check_cols,
            { key: "record_date", label: __("Date") },
            { key: "shift", label: __("Shift") },
            ...context_cols,
            { key: "operator_name", label: __("Operator") },
            { key: "overall_status", label: __("Result") },
            { key: "docstatus", label: __("Status") },
        ];

        const status_map = { 0: __("Draft"), 1: __("Submitted"), 2: __("Cancelled") };
        const status_cls = { 0: "qh-badge-amber", 1: "qh-badge-emerald", 2: "qh-badge-red" };

        const rows_html = records.map((r) => {
            const row_doctype = r.doctype || doctype;
            const cells = cols.map((c) => {
                let val = r[c.key];
                if (c.key === "docstatus") {
                    val = `<span class="qh-badge ${status_cls[val] || ""}">${status_map[val] || val}</span>`;
                } else if (c.key === "overall_status" && val) {
                    const cls = val === "Pass" || val === "Accepted" ? "qh-badge-emerald" :
                                val === "Fail" || val === "Rejected" ? "qh-badge-red" : "qh-badge-amber";
                    val = `<span class="qh-badge ${cls}">${frappe.utils.escape_html(val)}</span>`;
                } else if (c.key === "name") {
                    // a v1 "#Form/..." link opened "Page #Form not found"
                    val = `<a href="${frappe.utils.escape_html(frappe.utils.get_form_link(row_doctype, val))}">${frappe.utils.escape_html(val)}</a>`;
                } else if (c.key === "doctype") {
                    val = frappe.utils.escape_html(check_labels[val] || val || "-");
                } else {
                    val = frappe.utils.escape_html(val || "-");
                }
                return `<td>${val}</td>`;
            }).join("");
            return `<tr data-name="${frappe.utils.escape_html(r.name)}" data-doctype="${frappe.utils.escape_html(row_doctype)}">${cells}</tr>`;
        }).join("");

        const header_html = cols.map((c) => `<th>${c.label}</th>`).join("");

        $target.html(`
            <table class="qh-table">
                <thead><tr>${header_html}</tr></thead>
                <tbody>${rows_html}</tbody>
            </table>
        `);

        $target.find("tr[data-name]").on("click", (e) => {
            if ($(e.target).is("a")) return;
            const name = $(e.currentTarget).data("name");
            frappe.set_route("Form", $(e.currentTarget).attr("data-doctype"), name);
        });
    }

    load_metal_tab() {
        // Update CCP alert banner
        frappe.call({
            method: "isnack.isnack.page.quality_hub.quality_hub.get_qc_records",
            args: {
                doctype: "QC Metal Detector Log",
                filters: { record_date: frappe.datetime.get_today() },
                limit: 5,
            },
            callback: (r) => {
                const records = r.message || [];
                const $alert = this.$container.find("[data-role='ccp-alert']");
                const $text = this.$container.find("[data-role='ccp-alert-text']");
                if (records.length) {
                    const last = records[0];
                    $text.text(__("Last verification: {0} — Shift: {1}", [last.record_date, last.shift || "-"]));
                    $alert.removeClass("qh-ccp-alert-warn").addClass("qh-ccp-alert-ok");
                } else {
                    $text.text(__("No metal detector verification recorded today."));
                    $alert.removeClass("qh-ccp-alert-ok").addClass("qh-ccp-alert-warn");
                }
                this.render_record_list("metal", "QC Metal Detector Log", records);
            },
        });
    }

    load_completion_matrix(date) {
        const $target = this.$container.find("[data-role='completion-matrix']");
        $target.html(`<div class="text-muted small" style="padding:1rem">${__("Loading...")}</div>`);

        frappe.call({
            method: "isnack.isnack.page.quality_hub.quality_hub.get_completion_matrix",
            args: { date },
            callback: (r) => {
                if (!r.message) return;
                this.render_completion_matrix(r.message);
            },
        });
    }

    render_completion_matrix(data) {
        const { matrix, doctypes } = data;
        const shifts = ["Morning", "Afternoon", "Night"];
        const codes = Object.keys(doctypes);

        const icon_map = {
            submitted: '<span class="qh-matrix-cell qh-matrix-submitted">✅</span>',
            draft: '<span class="qh-matrix-cell qh-matrix-draft">🟡</span>',
            not_started: '<span class="qh-matrix-cell qh-matrix-not-started">—</span>',
            hidden: `<span class="qh-matrix-cell qh-matrix-not-started" title="${__("You may not read these records")}">·</span>`,
        };

        const shift_cls = {
            Morning: "qh-matrix-shift-morning",
            Afternoon: "qh-matrix-shift-afternoon",
            Night: "qh-matrix-shift-night",
        };

        const header = `<tr><th>${__("Shift")}</th>${codes.map((c) => `<th>${c}</th>`).join("")}</tr>`;
        const body = shifts.map((shift) => {
            const cells = codes.map((code) => {
                const status = (matrix[shift] || {})[code] || "not_started";
                return `<td class="text-center">${icon_map[status] || "—"}</td>`;
            }).join("");
            const cls = shift_cls[shift] || "";
            return `<tr><td><strong class="${cls}">${__(shift)}</strong></td>${cells}</tr>`;
        }).join("");

        const $target = this.$container.find("[data-role='completion-matrix']");
        $target.html(`
            <table class="qh-table qh-matrix">
                <thead>${header}</thead>
                <tbody>${body}</tbody>
            </table>
            <div style="margin-top:0.5rem;font-size:0.75rem;color:#6b7280">
                ✅ ${__("Submitted")} &nbsp; 🟡 ${__("Draft")} &nbsp; — ${__("Not started")}
            </div>
        `);
    }

    start_clock() {
        const $time = this.$container.find("[data-role='current-time']");
        const update = () => {
            const now = frappe.datetime.str_to_user(frappe.datetime.now_datetime());
            $time.text(now);
        };
        update();
        setInterval(update, 30 * 1000);
    }

    start_polling() {
        this.poll_interval = setInterval(() => {
            if (this.active_tab === "monitor") {
                this.refresh_data(true);
            }
        }, 30 * 1000);
    }

    refresh_data(from_timer) {
        frappe.call({
            method: "isnack.isnack.page.quality_hub.quality_hub.get_quality_hub_data",
            freeze: false,
            callback: (r) => {
                if (!r.message) return;
                this.update_ui(r.message, from_timer);
            },
        });

        // Also refresh QC record summary for stat cards
        frappe.call({
            method: "isnack.isnack.page.quality_hub.quality_hub.get_qc_record_summary",
            args: { date: frappe.datetime.get_today() },
            callback: (r) => {
                if (!r.message) return;
                this.render_qc_summary_cards(r.message);
            },
        });
    }

    render_qc_summary_cards(summary) {
        const $grid = this.$container.find("[data-role='qc-summary-grid']");
        const label_map = {
            QCA: __("Receiving"),
            QCB: __("Puffs Extr."),
            QCC: __("Rice Extr."),
            QCD: __("Frying"),
            QCF: __("Tasting"),
            QCG: __("Packaging"),
            QCH: __("Metal Det."),
            QCI: __("Weight"),
        };

        const cards = Object.entries(summary).map(([code, data]) => {
            const submitted = data.submitted || 0;
            const total = data.total || 0;
            const cls = submitted > 0 ? "qh-card-success" : total > 0 ? "qh-card-warn" : "";
            // a record type the user may not read has no counts to show
            const value = data.hidden
                ? `<span title="${__("You may not read these records")}">—</span>`
                : `${submitted}<span class="qh-card-total">/${total}</span>`;
            return `
                <div class="qh-card ${cls}">
                    <div class="qh-card-label">${label_map[code] || code}</div>
                    <div class="qh-card-value">${value}</div>
                </div>`;
        }).join("");

        $grid.css("--qh-summary-count", Object.keys(summary).length).html(cards);
    }

    update_ui(data, from_timer) {
        const stats = data.stats || {};
        const out_of_range = data.recent_out_of_range || [];

        // stats
        this.$container
            .find("[data-role='stat-completed-hour']")
            .text(stats.completed_last_hour || 0);
        this.$container
            .find("[data-role='stat-nc']")
            .text(stats.open_non_conformances || 0);

        this.$container
            .find("[data-role='badge-out-of-range']")
            .text(`${out_of_range.length} ${__("events")}`);

        this.render_out_of_range_table(out_of_range);
    }

    render_out_of_range_table(rows) {
        const $target = this.$container.find("[data-role='table-out-of-range']");
        if (!rows.length) {
            $target.html(
                `<div class="text-muted small">${__(
                    "No recent out-of-range readings."
                )}</div>`
            );
            return;
        }

        const html = `
            <table class="qh-table">
                <thead>
                    <tr>
                        <th>${__("When")}</th>
                        <th>${__("Parameter")}</th>
                        <th>${__("Item / Ref")}</th>
                        <th>${__("Type")}</th>
                        <th>${__("Inspection")}</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows
                        .map((r) => {
                            const ts = frappe.datetime.str_to_user(r.ts || "");
                            const ref =
                                r.reference_type && r.reference_name
                                    ? `${r.reference_type} ${r.reference_name}`
                                    : r.item_code || "-";
                            // a v1 "#Form/..." href is routed as page "#Form" ("Page #Form not found")
                            const inspection = r.quality_inspection
                                ? `<a href="${frappe.utils.escape_html(
                                      frappe.utils.get_form_link("Quality Inspection", r.quality_inspection)
                                  )}">${frappe.utils.escape_html(r.quality_inspection)}</a>`
                                : "-";

                            return `
                                <tr>
                                    <td>${ts}</td>
                                    <td>
                                        <span class="qh-chip qh-chip-out-of-range">
                                            ${frappe.utils.escape_html(
                                                r.specification || "-"
                                            )}
                                        </span>
                                    </td>
                                    <td>${frappe.utils.escape_html(ref)}</td>
                                    <td>${frappe.utils.escape_html(
                                        r.inspection_type || ""
                                    )}</td>
                                    <td>${inspection}</td>
                                </tr>`;
                        })
                        .join("")}
                </tbody>
            </table>
        `;

        $target.html(html);
    }

};
