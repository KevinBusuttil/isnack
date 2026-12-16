from isnack.utils import waste_figures


def execute():
    """What was wasted (2026-12): the QC Packaging Check's Carton Boxes Qty
    Wasted and the Puffs Extruder, Rice Extruder and Frying Line records'
    Product Material Qty Wasted came in, required. The records made before
    have none, and read the 0 Frappe gives a new number column: mark them
    (``before_waste_figures``), drafts too, so their form and print leave the
    figure out. A record deleted before is marked in its Deleted Document, so a
    restore brings it back as it was. Once only: run again, it would mark the
    records made since that gave a 0. See ``isnack/utils/waste_figures.py``.
    """
    waste_figures.mark_records_made_before()
