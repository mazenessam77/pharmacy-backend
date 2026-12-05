#!/usr/bin/env python3
"""
PharmaLink — prescription workflow (manual pharmacist review, no AI/OCR).

Renders docs/architecture/prescription-workflow-review.png:

  1 Patient uploads → 2 S3 (presigned PUT) → 3 Backend + MongoDB
  → 4 REVIEW_REQUIRED → 5 Pharmacist review → APPROVED | REJECTED

APPROVED / REJECTED are drawn dashed: they are the planned outcomes of review.
Today a prescription stays REVIEW_REQUIRED and the pharmacist responds with an
offer on the order (OrderResponse).

Run:  python3 docs/architecture/prescription_workflow.py
Needs: pip install diagrams  +  graphviz (brew install graphviz)
"""
from pathlib import Path

from diagrams import Cluster, Diagram, Edge
from diagrams.aws.storage import S3
from diagrams.generic.storage import Storage
from diagrams.onprem.client import User
from diagrams.onprem.compute import Server
from diagrams.onprem.database import MongoDB
from diagrams.programming.flowchart import Decision

OUT = Path(__file__).with_name("prescription-workflow-review")

graph_attr = {"fontsize": "22", "pad": "0.5", "nodesep": "0.7", "ranksep": "0.9", "splines": "spline"}
node_attr = {"fontsize": "12"}
FLOW = {"color": "#1f4e79", "penwidth": "2.0"}
OK = {"color": "#2e7d32", "penwidth": "2.0", "style": "dashed"}
NO = {"color": "#c62828", "penwidth": "2.0", "style": "dashed"}

with Diagram(
    "PharmaLink – Prescription Workflow",
    filename=str(OUT),
    show=False,
    direction="LR",
    outformat="png",
    graph_attr=graph_attr,
    node_attr=node_attr,
):
    patient = User("1. Prescription Upload\nPatient uploads image\nin the app")
    s3 = S3("2. Amazon S3\nupload via pre-signed URL\n(private bucket)")

    with Cluster("3. Backend & MongoDB"):
        backend = Server("Express backend\ncreates record")
        db = MongoDB("Prescription\npatientId + s3Key")

    with Cluster("Pending Review"):
        pending = Storage("4. REVIEW_REQUIRED\nawaits pharmacist")

    pharmacist = User("5. Pharmacist Review\nviews image (presigned GET)\nreads prescribed meds")
    decision = Decision("decision")

    approved = Storage("APPROVED\n(planned)")
    rejected = Storage("REJECTED\n(planned)")

    patient >> Edge(label="PUT image", **FLOW) >> s3
    s3 >> Edge(label="then app calls\nPOST /complete", **FLOW) >> backend
    backend >> Edge(**FLOW) >> db
    db >> Edge(**FLOW) >> pending
    pending >> Edge(**FLOW) >> pharmacist
    pharmacist >> Edge(**FLOW) >> decision
    decision >> Edge(label="approve", **OK) >> approved
    decision >> Edge(label="reject", **NO) >> rejected
