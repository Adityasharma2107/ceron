from sqlalchemy import select
from sqlalchemy.orm import Session

from db.models import RemediationTask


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
    db.commit()
    db.refresh(task)
    return task


def get_remediation_tasks(db: Session) -> list[RemediationTask]:
    """Return remediation tasks with the most recently updated first."""

    statement = select(RemediationTask).order_by(
        RemediationTask.updated_at.desc(), RemediationTask.id.desc()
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

    task.owner = owner
    task.status = status
    task.resolution_evidence = resolution_evidence
    db.commit()
    db.refresh(task)
    return task
