from sqlalchemy import select
from sqlalchemy.orm import Session

from db.models import RemediationTask, RemediationTaskEvent


def create_remediation_task(
    db: Session,
    recommendation_id: str,
    title: str,
    priority: str,
    owner: str | None,
) -> RemediationTask:
    """Persist a trackable response to a generated recommendation."""

    task = RemediationTask(
        recommendation_id=recommendation_id,
        title=title,
        priority=priority,
        owner=owner,
    )
    db.add(task)
    db.flush()
    db.add(
        RemediationTaskEvent(
            task_id=task.id,
            event_type="created",
            message="Work item created.",
        )
    )
    db.commit()
    db.refresh(task)
    return task


def get_remediation_tasks(db: Session) -> list[RemediationTask]:
    """Return remediation tasks with the most recently updated first."""

    statement = select(RemediationTask).order_by(
        RemediationTask.updated_at.desc(), RemediationTask.id.desc()
    )
    return list(db.scalars(statement))


def get_remediation_task_events(db: Session) -> list[RemediationTaskEvent]:
    """Return audit activity with the newest events first."""

    statement = select(RemediationTaskEvent).order_by(
        RemediationTaskEvent.created_at.desc(), RemediationTaskEvent.id.desc()
    )
    return list(db.scalars(statement))


def update_remediation_task(
    db: Session,
    task_id: int,
    owner: str | None,
    status: str,
    resolution_evidence: str | None,
) -> RemediationTask | None:
    """Update task ownership, lifecycle state, and resolution evidence."""

    task = db.get(RemediationTask, task_id)
    if task is None:
        return None

    changes = []
    if task.owner != owner:
        changes.append("owner updated")
    if task.status != status:
        changes.append(f"status changed to {status.replace('_', ' ')}")
    if task.resolution_evidence != resolution_evidence:
        changes.append("resolution evidence updated")

    task.owner = owner
    task.status = status
    task.resolution_evidence = resolution_evidence
    if changes:
        db.add(
            RemediationTaskEvent(
                task_id=task.id,
                event_type="updated",
                message="; ".join(changes).capitalize() + ".",
            )
        )
    db.commit()
    db.refresh(task)
    return task
