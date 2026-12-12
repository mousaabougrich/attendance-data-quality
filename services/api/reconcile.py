"""Reconcile extracted rows against a roster without assigning marks by row order."""
import unicodedata
import math
from collections import Counter
from difflib import SequenceMatcher


def normalized(value):
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())


def reconcile(roster, observations, assessment):
    if not assessment.strip():
        raise ValueError("An assessment is required.")
    if not isinstance(roster, list) or not roster or len(roster) > 1000:
        raise ValueError("Supply between 1 and 1000 roster students.")
    if any(not isinstance(student, dict) or not {"id", "name"} <= student.keys() for student in roster):
        raise ValueError("Each roster student needs id and name fields.")
    ids = [student["id"] for student in roster]
    if any(not isinstance(value, str) or not value.strip() for value in ids) or len(set(ids)) != len(ids):
        raise ValueError("Roster IDs must be unique nonempty strings.")
    if any(not isinstance(student["name"], str) or not student["name"].strip() for student in roster):
        raise ValueError("Roster names must be nonempty strings.")
    names = Counter(normalized(student["name"]) for student in roster)
    claims = {value: [] for value in ids}
    unmatched = []
    for index, observation in enumerate(observations):
        supplied_id = observation.get("student_id")
        candidates = [student for student in roster if student["id"] == supplied_id] if supplied_id else [
            student for student in roster
            if normalized(student["name"]) == normalized(observation["name"])
            and names[normalized(student["name"])] == 1
        ]
        if len(candidates) == 1:
            claims[candidates[0]["id"]].append((index, observation))
        else:
            # Suggestions support review only. They never carry an assigned mark.
            suggestions = sorted(roster, key=lambda student: SequenceMatcher(
                None, normalized(observation["name"]), normalized(student["name"])
            ).ratio(), reverse=True)[:3]
            unmatched.append({"observation": index, "reason": "Unknown ID" if supplied_id else "Unresolved name",
                              "suggested_ids": [student["id"] for student in suggestions]})
    results = []
    for student in roster:
        matches = claims[student["id"]]
        result = {"student_id": student["id"], "name": student["name"], "assessment": assessment,
                  "mark": None, "state": "missing", "observation": None}
        if len(matches) > 1:
            result["state"] = "duplicate"
        elif matches:
            index, observation = matches[0]
            result["observation"] = index
            if observation.get("student_id") != student["id"]:
                result["state"] = "confirm_name_match"
            elif normalized(observation["name"]) != normalized(student["name"]):
                result["state"] = "identity_conflict"
            elif observation.get("issues"):
                result["state"] = "review"
            elif observation["mark"] is None:
                result["state"] = "unreadable"
            elif (isinstance(observation["mark"], bool)
                  or not isinstance(observation["mark"], (int, float))
                  or not math.isfinite(observation["mark"])
                  or not 0 <= observation["mark"] <= 20):
                result["state"] = "invalid_mark"
            else:
                result["state"] = "candidate"
                result["mark"] = observation["mark"]
        results.append(result)
    return {"assessment": assessment, "students": results, "unmatched": unmatched,
            "observations": observations, "requires_teacher_confirmation": True}
