
"""add recruitment timesheets assets and documents

Revision ID: 4493733a501e
Revises: 9bcca45c223a
Create Date: 2026-12-06 13:07:47.938254
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# Revision identifiers
revision: str = '4493733a501e'
down_revision: Union[str, Sequence[str], None] = '9bcca45c223a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create missing application tables."""

    # ==========================================
    # ASSET TRANSACTIONS
    # ==========================================

    op.create_table(
        'asset_transactions',
        sa.Column('id', sa.String(length=40), nullable=False),
        sa.Column('action', sa.String(length=40), nullable=False),
        sa.Column('item_name', sa.String(length=150), nullable=False),
        sa.Column('details', sa.String(length=500), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index(
        'ix_asset_transactions_created_at',
        'asset_transactions',
        ['created_at'],
        unique=False
    )

    op.create_index(
        op.f('ix_asset_transactions_id'),
        'asset_transactions',
        ['id'],
        unique=False
    )

    # ==========================================
    # ASSETS
    # ==========================================

    op.create_table(
        'assets',
        sa.Column('id', sa.String(length=30), nullable=False),
        sa.Column('name', sa.String(length=150), nullable=False),
        sa.Column('category', sa.String(length=60), nullable=False),
        sa.Column('assigned_to', sa.String(length=150), nullable=True),
        sa.Column('department', sa.String(length=100), nullable=True),
        sa.Column('purchase_date', sa.Date(), nullable=True),
        sa.Column('condition', sa.String(length=40), nullable=False),
        sa.Column('status', sa.String(length=30), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index(
        op.f('ix_assets_id'),
        'assets',
        ['id'],
        unique=False
    )

    # ==========================================
    # INVENTORY ITEMS
    # ==========================================

    op.create_table(
        'inventory_items',
        sa.Column('id', sa.String(length=30), nullable=False),
        sa.Column('name', sa.String(length=150), nullable=False),
        sa.Column('category', sa.String(length=80), nullable=False),
        sa.Column('quantity', sa.Integer(), nullable=False),
        sa.Column('minimum', sa.Integer(), nullable=False),
        sa.Column('supplier', sa.String(length=150), nullable=True),
        sa.CheckConstraint(
            'minimum >= 0',
            name='ck_inventory_minimum_nonnegative'
        ),
        sa.CheckConstraint(
            'quantity >= 0',
            name='ck_inventory_quantity_nonnegative'
        ),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index(
        op.f('ix_inventory_items_id'),
        'inventory_items',
        ['id'],
        unique=False
    )

    # ==========================================
    # RECRUITMENT CANDIDATES
    # ==========================================

    op.create_table(
        'recruitment_candidates',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('first_name', sa.String(length=100), nullable=False),
        sa.Column('last_name', sa.String(length=100), nullable=False),
        sa.Column('email', sa.String(length=150), nullable=False),
        sa.Column('phone', sa.String(length=20), nullable=True),
        sa.Column('experience', sa.String(length=100), nullable=True),
        sa.Column('skills', sa.Text(), nullable=True),
        sa.Column('resume_url', sa.String(length=500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index(
        op.f('ix_recruitment_candidates_email'),
        'recruitment_candidates',
        ['email'],
        unique=True
    )

    op.create_index(
        op.f('ix_recruitment_candidates_id'),
        'recruitment_candidates',
        ['id'],
        unique=False
    )

    # ==========================================
    # RECRUITMENT JOBS
    # ==========================================

    op.create_table(
        'recruitment_jobs',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('job_title', sa.String(length=150), nullable=False),
        sa.Column('department', sa.String(length=100), nullable=False),
        sa.Column('location', sa.String(length=150), nullable=False),
        sa.Column('employment_type', sa.String(length=50), nullable=False),
        sa.Column('experience', sa.String(length=100), nullable=True),
        sa.Column('salary_range', sa.String(length=100), nullable=True),
        sa.Column('openings', sa.Integer(), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('requirements', sa.Text(), nullable=True),
        sa.Column('status', sa.String(length=30), nullable=False),
        sa.Column('posted_date', sa.Date(), nullable=False),
        sa.Column('closing_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index(
        op.f('ix_recruitment_jobs_id'),
        'recruitment_jobs',
        ['id'],
        unique=False
    )

    # ==========================================
    # RECRUITMENT APPLICATIONS
    # ==========================================

    op.create_table(
        'recruitment_applications',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('job_id', sa.Integer(), nullable=False),
        sa.Column('candidate_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=40), nullable=False),
        sa.Column('applied_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('interview_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(
            ['candidate_id'],
            ['recruitment_candidates.id'],
            ondelete='CASCADE'
        ),
        sa.ForeignKeyConstraint(
            ['job_id'],
            ['recruitment_jobs.id'],
            ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint(
            'job_id',
            'candidate_id',
            name='uq_recruitment_job_candidate'
        )
    )

    op.create_index(
        'ix_recruitment_application_status',
        'recruitment_applications',
        ['status'],
        unique=False
    )

    op.create_index(
        op.f('ix_recruitment_applications_candidate_id'),
        'recruitment_applications',
        ['candidate_id'],
        unique=False
    )

    op.create_index(
        op.f('ix_recruitment_applications_id'),
        'recruitment_applications',
        ['id'],
        unique=False
    )

    op.create_index(
        op.f('ix_recruitment_applications_job_id'),
        'recruitment_applications',
        ['job_id'],
        unique=False
    )

    # ==========================================
    # EMPLOYEE DOCUMENTS
    # ==========================================

    op.create_table(
        'employee_documents',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('employee_id', sa.Integer(), nullable=False),
        sa.Column('document_name', sa.String(length=200), nullable=False),
        sa.Column('document_type', sa.String(length=100), nullable=False),
        sa.Column('upload_date', sa.Date(), nullable=False),
        sa.Column('expiry_date', sa.Date(), nullable=True),
        sa.Column('status', sa.String(length=30), nullable=False),
        sa.Column('file_name', sa.String(length=255), nullable=False),
        sa.Column('stored_file_name', sa.String(length=255), nullable=False),
        sa.Column('file_path', sa.String(length=500), nullable=False),
        sa.Column('content_type', sa.String(length=100), nullable=True),
        sa.Column('file_size', sa.Integer(), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ['employee_id'],
            ['employees.id'],
            ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('stored_file_name')
    )

    op.create_index(
        op.f('ix_employee_documents_employee_id'),
        'employee_documents',
        ['employee_id'],
        unique=False
    )

    op.create_index(
        'ix_employee_documents_employee_status',
        'employee_documents',
        ['employee_id', 'status'],
        unique=False
    )

    op.create_index(
        op.f('ix_employee_documents_id'),
        'employee_documents',
        ['id'],
        unique=False
    )

    op.create_index(
        op.f('ix_employee_documents_status'),
        'employee_documents',
        ['status'],
        unique=False
    )

    # ==========================================
    # TIMESHEETS
    # ==========================================

    op.create_table(
        'timesheets',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('employee_id', sa.Integer(), nullable=False),
        sa.Column('work_date', sa.Date(), nullable=False),
        sa.Column('check_in', sa.Time(), nullable=False),
        sa.Column('check_out', sa.Time(), nullable=False),
        sa.Column('break_minutes', sa.Integer(), nullable=False),
        sa.Column('working_hours', sa.Float(), nullable=False),
        sa.Column('status', sa.String(length=30), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('submitted_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approved_by', sa.String(length=150), nullable=True),
        sa.CheckConstraint(
            'break_minutes >= 0',
            name='ck_timesheet_break_nonnegative'
        ),
        sa.CheckConstraint(
            'working_hours >= 0',
            name='ck_timesheet_hours_nonnegative'
        ),
        sa.ForeignKeyConstraint(
            ['employee_id'],
            ['employees.id'],
            ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint(
            'employee_id',
            'work_date',
            name='uq_timesheet_employee_work_date'
        )
    )

    op.create_index(
        'ix_timesheets_date_status',
        'timesheets',
        ['work_date', 'status'],
        unique=False
    )

    op.create_index(
        op.f('ix_timesheets_employee_id'),
        'timesheets',
        ['employee_id'],
        unique=False
    )

    op.create_index(
        op.f('ix_timesheets_id'),
        'timesheets',
        ['id'],
        unique=False
    )

    op.create_index(
        op.f('ix_timesheets_status'),
        'timesheets',
        ['status'],
        unique=False
    )

    op.create_index(
        op.f('ix_timesheets_work_date'),
        'timesheets',
        ['work_date'],
        unique=False
    )

    # ==========================================
    # EXISTING TABLE INDEX
    # ==========================================

    # This index was missing in the Neon query results.
    op.create_index(
        op.f('ix_salary_structures_employee_id'),
        'salary_structures',
        ['employee_id'],
        unique=False
    )


def downgrade() -> None:
    """Remove only objects created by this migration."""

    # Existing table index
    op.drop_index(
        op.f('ix_salary_structures_employee_id'),
        table_name='salary_structures'
    )

    # Timesheets
    op.drop_index(
        op.f('ix_timesheets_work_date'),
        table_name='timesheets'
    )
    op.drop_index(
        op.f('ix_timesheets_status'),
        table_name='timesheets'
    )
    op.drop_index(
        op.f('ix_timesheets_id'),
        table_name='timesheets'
    )
    op.drop_index(
        op.f('ix_timesheets_employee_id'),
        table_name='timesheets'
    )
    op.drop_index(
        'ix_timesheets_date_status',
        table_name='timesheets'
    )
    op.drop_table('timesheets')

    # Employee documents
    op.drop_index(
        op.f('ix_employee_documents_status'),
        table_name='employee_documents'
    )
    op.drop_index(
        op.f('ix_employee_documents_id'),
        table_name='employee_documents'
    )
    op.drop_index(
        'ix_employee_documents_employee_status',
        table_name='employee_documents'
    )
    op.drop_index(
        op.f('ix_employee_documents_employee_id'),
        table_name='employee_documents'
    )
    op.drop_table('employee_documents')

    # Recruitment applications
    op.drop_index(
        op.f('ix_recruitment_applications_job_id'),
        table_name='recruitment_applications'
    )
    op.drop_index(
        op.f('ix_recruitment_applications_id'),
        table_name='recruitment_applications'
    )
    op.drop_index(
        op.f('ix_recruitment_applications_candidate_id'),
        table_name='recruitment_applications'
    )
    op.drop_index(
        'ix_recruitment_application_status',
        table_name='recruitment_applications'
    )
    op.drop_table('recruitment_applications')

    # Recruitment jobs
    op.drop_index(
        op.f('ix_recruitment_jobs_id'),
        table_name='recruitment_jobs'
    )
    op.drop_table('recruitment_jobs')

    # Recruitment candidates
    op.drop_index(
        op.f('ix_recruitment_candidates_id'),
        table_name='recruitment_candidates'
    )
    op.drop_index(
        op.f('ix_recruitment_candidates_email'),
        table_name='recruitment_candidates'
    )
    op.drop_table('recruitment_candidates')

    # Inventory
    op.drop_index(
        op.f('ix_inventory_items_id'),
        table_name='inventory_items'
    )
    op.drop_table('inventory_items')

    # Assets
    op.drop_index(
        op.f('ix_assets_id'),
        table_name='assets'
    )
    op.drop_table('assets')

    # Asset transactions
    op.drop_index(
        op.f('ix_asset_transactions_id'),
        table_name='asset_transactions'
    )
    op.drop_index(
        'ix_asset_transactions_created_at',
        table_name='asset_transactions'
    )
    op.drop_table('asset_transactions')
