# Copyright (c) 2026, Busuttil Technologies Limited and contributors
# For license information, please see license.txt

"""What was wasted (2026-12), and the QC records made before it.

Since 2026-12 the QC Packaging Check records the Carton Boxes Qty Wasted,
beside the Packing Film Qty Wasted it recorded already, and the Puffs
Extruder, Rice Extruder and Frying Line records the Product Material Qty
Wasted, each required. A record made before has none: its column reads the 0
Frappe gives a new number column, which would read as nothing wasted. So the
records made before are marked (``before_waste_figures``, hidden, set by the
patch through ``mark_records_made_before``), and the figure is left off their
form (``depends_on``) and their print (``leave_out_of_print``).

Amend carries the mark and the figure (Frappe copies a ``no_copy`` field to
an amendment); Duplicate carries neither (both ``no_copy``): a duplicate is a
record made since, and asks for its own figure, where it would take the 0 of a
record made before as given. A figure given to a record made before (a Report
view or Bulk Edit of a draft, an API call) is refused on save
(``refuse_a_figure``). A form loaded before the migrate sends neither the mark
nor the figure, so its save is refused for the figure (``reqd``) until it is
reloaded: the mark needs no keeping. A Data Import of a record from before
gives the mark itself; an amendment of a record marked, or a packaging check
of the earlier layout, takes it when it gives no figure (``qc_import``).
"""

import json

import frappe
from frappe import _
from frappe.utils import cint, flt

MARK = "before_waste_figures"

# each record type's figure that came in in 2026-12, which a record made before
# has none of
FIGURES = {
    "QC Packaging Check": "carton_boxes_qty_wasted",
    "QC Puffs Extruder Record": "product_material_qty_wasted",
    "QC Rice Extruder Record": "product_material_qty_wasted",
    "QC Frying Line Record": "product_material_qty_wasted",
}


def made_before(doc) -> bool:
    """Whether ``doc`` (a record or a dict) was made before the waste figures."""
    return bool(cint(doc.get(MARK)))


def leave_out_of_print(doc):
    """``before_print``: the standard print does not evaluate depends_on,
    which leaves the figure off the form of a record made before. Leave it out
    of the print too (in memory only): a record made since prints its figure,
    a 0 too."""
    if made_before(doc):
        doc.set(FIGURES[doc.doctype], None)


def refuse_a_figure(doc):
    """``validate``: a record made before has no figure, and its form and print
    leave it out, so one given to it (a Report view or Bulk Edit of a draft, an
    API call) is refused rather than kept out of sight. A Data Import names it
    first, with the way to enter a record made since (``qc_import``)."""
    figure = FIGURES[doc.doctype]
    if made_before(doc) and flt(doc.get(figure)):
        frappe.throw(
            _("{0}: not recorded on a record made before the waste figures came in, whose form and print leave it out.").format(
                _(doc.meta.get_label(figure))
            ),
            title=_("Not Recorded Before the Waste Figures"),
        )


def mark_records_made_before():
    """The patch's: mark each record the migrate finds (submitted, cancelled
    and drafts alike) whose figure reads 0, the column's own. A figure other
    than 0, which only a site that had the figures before the mark can hold, is
    one entered: it is not hidden. A plain update leaves ``modified`` (and so
    the version history) alone. It runs once, on the migrate that brings the
    figures in, as the Patch Log keeps it: run again (``run-patch --force``,
    or its line in patches.txt changed), it would mark the records made since
    whose figure is a 0 given, an answer.

    A record deleted before is marked in its Deleted Document too, and given
    the 0 its column would give it, so a restore brings it back as it was:
    Frappe would otherwise ask for the figure."""
    for doctype, figure in FIGURES.items():
        if not (frappe.db.has_column(doctype, MARK) and frappe.db.has_column(doctype, figure)):
            continue
        frappe.db.sql(f"update `tab{doctype}` set {MARK} = 1 where {figure} = 0")
        for deleted in frappe.get_all(
            "Deleted Document", filters={"deleted_doctype": doctype, "restored": 0}, fields=["name", "data"]
        ):
            data = json.loads(deleted.data)
            if flt(data.get(figure)):
                continue
            data[MARK] = 1
            data[figure] = 0
            frappe.db.set_value("Deleted Document", deleted.name, "data", frappe.as_json(data), update_modified=False)
