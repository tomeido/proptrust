"""Alembic 초기 마이그레이션 — PropTrust 전체 스키마 생성."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # users 테이블
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("wallet_address", sa.String(42), nullable=False),
        sa.Column("user_type", sa.String(20), nullable=False, server_default="bidder"),
        sa.Column("name", sa.String(100), nullable=True),
        sa.Column("email", sa.String(200), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("wallet_address"),
    )
    op.create_index("ix_users_wallet_address", "users", ["wallet_address"])

    # auction_cases 테이블
    op.create_table(
        "auction_cases",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("channel", sa.String(20), nullable=False),
        sa.Column("case_number", sa.String(100), nullable=False),
        sa.Column("court_name", sa.String(100), nullable=True),
        sa.Column("status", sa.String(30), nullable=True, server_default="upcoming"),
        sa.Column("min_bid_amount", sa.Numeric(20, 0), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("docs_required", postgresql.JSONB(), nullable=True),
        sa.Column("commit_deadline", sa.DateTime(), nullable=True),
        sa.Column("reveal_deadline", sa.DateTime(), nullable=True),
        sa.Column("auction_date", sa.DateTime(), nullable=True),
        sa.Column("on_chain_auction_id", sa.BigInteger(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("case_number"),
    )
    op.create_index("ix_auction_cases_case_number", "auction_cases", ["case_number"])

    # property_items 테이블
    op.create_table(
        "property_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("auction_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("address", sa.String(300), nullable=True),
        sa.Column("property_type", sa.String(50), nullable=True),
        sa.Column("area_sqm", sa.Numeric(10, 2), nullable=True),
        sa.Column("floor", sa.Integer(), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["auction_id"], ["auction_cases.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )

    # proxy_agents 테이블
    op.create_table(
        "proxy_agents",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("region", sa.String(100), nullable=False),
        sa.Column("license_number", sa.String(50), nullable=True),
        sa.Column("rating", sa.Numeric(3, 2), nullable=True, server_default="0"),
        sa.Column("review_count", sa.Integer(), nullable=True, server_default="0"),
        sa.Column("fee_rate", sa.Numeric(5, 2), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=True, server_default="true"),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # bid_commits 테이블
    op.create_table(
        "bid_commits",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("auction_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("commit_hash", sa.String(66), nullable=False),
        sa.Column("tx_hash", sa.String(66), nullable=True),
        sa.Column("deposit", sa.Numeric(20, 0), nullable=True),
        sa.Column("revealed", sa.Boolean(), nullable=True, server_default="false"),
        sa.Column("reveal_amount", sa.Numeric(20, 0), nullable=True),
        sa.Column("status", sa.String(20), nullable=True, server_default="committed"),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["auction_id"], ["auction_cases.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # escrow_deposits 테이블
    op.create_table(
        "escrow_deposits",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("auction_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("amount", sa.Numeric(20, 0), nullable=False),
        sa.Column("tx_hash", sa.String(66), nullable=True),
        sa.Column("status", sa.String(20), nullable=True, server_default="locked"),
        sa.Column("locked_at", sa.DateTime(), nullable=True),
        sa.Column("released_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["auction_id"], ["auction_cases.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # submission_proofs 테이블
    op.create_table(
        "submission_proofs",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("auction_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("agent_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("ipfs_hash", sa.String(100), nullable=True),
        sa.Column("proof_type", sa.String(50), nullable=True),
        sa.Column("status", sa.String(20), nullable=True, server_default="pending"),
        sa.Column("verified_by", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.Column("verified_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["auction_id"], ["auction_cases.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["agent_id"], ["proxy_agents.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # oracle_decisions 테이블
    op.create_table(
        "oracle_decisions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("auction_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("operator_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("outcome", sa.String(30), nullable=False),
        sa.Column("winner_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("evidence_hash", sa.String(100), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("decided_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["auction_id"], ["auction_cases.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["operator_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["winner_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # documents 테이블
    op.create_table(
        "documents",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("auction_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("doc_type", sa.String(100), nullable=False),
        sa.Column("file_ref", sa.String(300), nullable=True),
        sa.Column("status", sa.String(20), nullable=True, server_default="pending"),
        sa.Column("reviewed_by", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("review_notes", sa.Text(), nullable=True),
        sa.Column("uploaded_at", sa.DateTime(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["auction_id"], ["auction_cases.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("documents")
    op.drop_table("oracle_decisions")
    op.drop_table("submission_proofs")
    op.drop_table("escrow_deposits")
    op.drop_table("bid_commits")
    op.drop_table("proxy_agents")
    op.drop_table("property_items")
    op.drop_index("ix_auction_cases_case_number", "auction_cases")
    op.drop_table("auction_cases")
    op.drop_index("ix_users_wallet_address", "users")
    op.drop_table("users")
