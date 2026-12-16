# Copyright (c) 2026, Busuttil Technologies Limited and contributors
# For license information, please see license.txt

"""What was wasted (2026-12), and the QC records made before it: marked, so
their form and print leave the figure out (no database)."""

import glob
import json
import os
import unittest
from types import SimpleNamespace
from unittest.mock import call, patch

import frappe

from isnack.isnack.doctype.qc_frying_line_record.qc_frying_line_record import QCFryingLineRecord
from isnack.isnack.doctype.qc_packaging_check.qc_packaging_check import EARLIER_FIELDS, QCPackagingCheck
from isnack.isnack.doctype.qc_puffs_extruder_record import qc_puffs_extruder_record
from isnack.isnack.doctype.qc_puffs_extruder_record.qc_puffs_extruder_record import QCPuffsExtruderRecord
from isnack.isnack.doctype.qc_rice_extruder_record import qc_rice_extruder_record
from isnack.isnack.doctype.qc_rice_extruder_record.qc_rice_extruder_record import QCRiceExtruderRecord
from isnack.isnack.page.quality_hub.quality_hub import QC_DIALOG_CONFIG
from isnack.patches.v1_0 import qc_waste_figures_made_before as patch_module
from isnack.utils import waste_figures
from isnack.utils.waste_figures import FIGURES, MARK

APP_DIR = os.path.join(os.path.dirname(__file__), "..")
DOCTYPE_DIR = os.path.join(APP_DIR, "isnack", "doctype")


def _doctype(doctype):
    folder = doctype.lower().replace(" ", "_")
    with open(os.path.join(DOCTYPE_DIR, folder, f"{folder}.json")) as fh:
        return json.load(fh)


def _fields(definition):
    return {f["fieldname"]: f for f in definition["fields"]}


class TestTheMark(unittest.TestCase):
    def test_each_record_with_a_figure_has_one(self):
        marked = set()
        for path in glob.glob(os.path.join(DOCTYPE_DIR, "*", "*.json")):
            with open(path) as fh:
                definition = json.load(fh)
            if isinstance(definition, dict) and any(f.get("fieldname") == MARK for f in definition.get("fields", [])):
                marked.add(definition["name"])
        self.assertEqual(marked, set(FIGURES))

    def test_hidden_kept_out_of_print_and_carried_only_by_amend(self):
        for doctype in FIGURES:
            definition = _doctype(doctype)
            mark = _fields(definition)[MARK]
            self.assertEqual(
                {k: mark.get(k) for k in ("fieldtype", "label", "default", "hidden", "read_only", "no_copy", "print_hide")},
                {
                    "fieldtype": "Check",
                    "label": "Made Before the Waste Figures",
                    "default": "0",
                    "hidden": 1,
                    "read_only": 1,
                    "no_copy": 1,  # Duplicate makes a record made since; Amend carries it
                    "print_hide": 1,
                },
                doctype,
            )
            self.assertEqual(definition["field_order"][-1], MARK, doctype)
            self.assertEqual(definition["field_order"], [f["fieldname"] for f in definition["fields"]], doctype)

    def test_the_figure_is_left_off_the_form_of_a_record_made_before(self):
        for doctype, figure in FIGURES.items():
            field = _fields(_doctype(doctype))[figure]
            self.assertEqual(field.get("depends_on"), f"eval:!doc.{MARK}", doctype)
            # still required on a record made since: one made before holds the
            # column's 0, which the form and the server take as given
            self.assertEqual(field.get("reqd"), 1, doctype)
            # so a Duplicate, a record made since, asks for its own, where it
            # would take that 0 as given; Amend copies it, with the mark
            self.assertEqual(field.get("no_copy"), 1, doctype)
            self.assertNotIn("print_hide_if_no_value", field, doctype)  # a 0 given prints
        # the film's figure, which the packaging check recorded before, stays,
        # and a Duplicate copies it as before
        film = _fields(_doctype("QC Packaging Check"))["qty_wasted"]
        self.assertNotIn("depends_on", film)
        self.assertNotIn("no_copy", film)

    def test_the_figures_are_those_the_quality_hub_sends(self):
        for doctype, figure in FIGURES.items():
            self.assertEqual(QC_DIALOG_CONFIG[doctype]["sent_since_2026_12"], (figure,), doctype)


_LABELS = {f["fieldname"]: f.get("label") for doctype in FIGURES for f in _doctype(doctype)["fields"]}


class _Record(frappe._dict):
    meta = SimpleNamespace(has_field=lambda fieldname: True, get_label=lambda fieldname: _LABELS[fieldname])

    def set(self, fieldname, value):
        self[fieldname] = value


class TestPrint(unittest.TestCase):
    """The standard print does not evaluate depends_on."""

    def _printed(self, doctype, **values):
        if doctype == "QC Packaging Check":
            record = _Record(dict.fromkeys(EARLIER_FIELDS), earlier_layout=0, qty_wasted=1.5)
            record.in_earlier_layout = lambda: QCPackagingCheck.in_earlier_layout(record)
            controller = QCPackagingCheck
        else:
            module, controller = {
                "QC Puffs Extruder Record": (qc_puffs_extruder_record, QCPuffsExtruderRecord),
                "QC Rice Extruder Record": (qc_rice_extruder_record, QCRiceExtruderRecord),
                "QC Frying Line Record": (None, QCFryingLineRecord),
            }[doctype]
            record = _Record({table: [] for table in getattr(module, "SUMMARIES", {})})
        record.update(doctype=doctype, **values)
        controller.before_print(record, frappe._dict())  # as Frappe calls it: with the print settings
        return record

    def test_a_record_made_before_prints_none(self):
        for doctype, figure in FIGURES.items():
            printed = self._printed(doctype, **{MARK: 1, figure: 0})
            self.assertIsNone(printed[figure], doctype)
        # the film's figure it recorded prints
        self.assertEqual(self._printed("QC Packaging Check", **{MARK: 1})["qty_wasted"], 1.5)

    def test_a_record_made_since_prints_its_figure_a_0_too(self):
        for doctype, figure in FIGURES.items():
            for given in (0, 2.5):
                printed = self._printed(doctype, **{MARK: 0, figure: given})
                self.assertEqual(printed[figure], given, (doctype, given))


class _Checked(Exception):
    pass


class TestAFigureGiven(unittest.TestCase):
    """A record made before has no figure. Given one outside a Data Import (a
    Report view or Bulk Edit of a draft, an API call), its save refuses it, as
    its form and print would leave it out."""

    CONTROLLERS = {
        "QC Packaging Check": QCPackagingCheck,
        "QC Puffs Extruder Record": QCPuffsExtruderRecord,
        "QC Rice Extruder Record": QCRiceExtruderRecord,
        "QC Frying Line Record": QCFryingLineRecord,
    }

    # Frappe does not cast a value before validate: a call sent form-encoded
    # (frappe.db.set_value from a form script) gives a figure as text, "2" or "0"

    def test_refused_on_a_record_made_before(self):
        for doctype, figure in FIGURES.items():
            label = _LABELS[figure].replace("(", r"\(").replace(")", r"\)")
            for given in (2, "2"):
                with self.assertRaisesRegex(
                    frappe.ValidationError,
                    rf"^{label}: not recorded on a record made before the waste figures came in, whose form and print leave it out\.$",
                ):
                    waste_figures.refuse_a_figure(_Record({MARK: 1, figure: given}, doctype=doctype))

    def test_none_given_or_a_record_made_since(self):
        for doctype, figure in FIGURES.items():
            for values in (
                {MARK: 1, figure: 0},
                {MARK: 1, figure: "0"},
                {MARK: 1, figure: "0.0"},
                {MARK: 0, figure: 2.5},
                {MARK: "0", figure: "2"},
                {MARK: 0, figure: 0},
                {figure: 2.5},
            ):
                waste_figures.refuse_a_figure(_Record(values, doctype=doctype))

    def test_every_save_asks(self):
        for doctype, controller in self.CONTROLLERS.items():
            record = _Record(doctype=doctype)
            with patch.object(
                waste_figures, "refuse_a_figure", autospec=True, side_effect=_Checked
            ) as check, self.assertRaises(_Checked):
                controller.validate(record)
            check.assert_called_once_with(record)  # of the record saved


def _row(name, **values):
    return frappe._dict(name=name, **values)


@patch("frappe.db.set_value")
@patch("frappe.db.sql")
@patch("frappe.get_all")
@patch("frappe.db.has_column", return_value=True)
class TestPatch(unittest.TestCase):
    def _deleted(self, deleted):
        """frappe.get_all of Deleted Document: {deleted doctype: [snapshots]}."""

        def get_all(doctype, filters=None, **kw):
            self.assertEqual(doctype, "Deleted Document")
            of = filters["deleted_doctype"]
            return [_row(f"DD-{of}-{i}", data=json.dumps(data)) for i, data in enumerate(deleted.get(of, []))]

        return get_all

    def test_the_records_made_before_are_marked(self, _has, get_all, sql, set_value):
        get_all.side_effect = self._deleted({})
        patch_module.execute()
        # submitted, cancelled and drafts alike; a figure entered (a site that
        # had the figures before the mark) is not hidden
        self.assertEqual(
            sql.call_args_list,
            [
                call("update `tabQC Packaging Check` set before_waste_figures = 1 where carton_boxes_qty_wasted = 0"),
                call("update `tabQC Puffs Extruder Record` set before_waste_figures = 1 where product_material_qty_wasted = 0"),
                call("update `tabQC Rice Extruder Record` set before_waste_figures = 1 where product_material_qty_wasted = 0"),
                call("update `tabQC Frying Line Record` set before_waste_figures = 1 where product_material_qty_wasted = 0"),
            ],
        )
        set_value.assert_not_called()

    def test_a_record_deleted_before_is_restored_as_it_was(self, _has, get_all, sql, set_value):
        before = {"doctype": "QC Frying Line Record", "name": "QCD-2026-00003", "docstatus": 1}
        since = {**before, "name": "QCD-2026-00030", "product_material_qty_wasted": 2.5, MARK: 0}
        a_zero = {**before, "name": "QCD-2026-00031", "product_material_qty_wasted": 0.0}
        get_all.side_effect = self._deleted({"QC Frying Line Record": [before, since, a_zero]})
        patch_module.execute()
        # marked, and given the column's 0, which a restore would otherwise be asked for
        self.assertEqual(
            [(c.args[1], json.loads(c.args[3])) for c in set_value.call_args_list],
            [
                ("DD-QC Frying Line Record-0", {**before, MARK: 1, "product_material_qty_wasted": 0}),
                ("DD-QC Frying Line Record-2", {**a_zero, MARK: 1}),
            ],
        )
        for c in set_value.call_args_list:
            self.assertEqual((c.args[0], c.args[2], c.kwargs), ("Deleted Document", "data", {"update_modified": False}))
        get_all.assert_any_call(
            "Deleted Document", filters={"deleted_doctype": "QC Frying Line Record", "restored": 0}, fields=["name", "data"]
        )

    def test_nothing_before_the_model_sync_adds_the_mark(self, has_column, get_all, sql, set_value):
        has_column.side_effect = lambda doctype, column: column != MARK
        patch_module.execute()
        sql.assert_not_called()
        get_all.assert_not_called()
        set_value.assert_not_called()

    def test_it_runs_after_the_model_sync(self, *_mocks):
        with open(os.path.join(APP_DIR, "patches.txt")) as fh:
            pre, post = fh.read().split("[post_model_sync]")
        self.assertNotIn("qc_waste_figures_made_before", pre)
        self.assertIn("isnack.patches.v1_0.qc_waste_figures_made_before", post.split())


class TestMadeBefore(unittest.TestCase):
    def test_the_mark(self):
        # a Check as a form-encoded call or a JSON import gives it too: "1", "0"
        for marked in ({MARK: 1}, {MARK: "1"}):
            self.assertTrue(waste_figures.made_before(marked), marked)
        for unmarked in ({MARK: 0}, {MARK: "0"}, {MARK: None}, {}):
            self.assertFalse(waste_figures.made_before(unmarked), unmarked)
