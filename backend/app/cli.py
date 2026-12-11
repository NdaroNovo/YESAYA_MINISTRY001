"""Amri za usimamizi wa backend.

    python -m app.cli seed-defaults              # aina za matoleo + Super Admin wa kwanza (kutoka .env)
    python -m app.cli seed-demo [--reset]        # data ya demo
    python -m app.cli create-admin USERNAME      # Super Admin (nenosiri linaombwa)
"""

import argparse
import getpass
import os
import sys

from app.core.database import SessionLocal
from app.core.roles import Role
from app.core.security import PasswordHasher, PasswordPolicy
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.seeders.demo_data_seeder import DemoDataSeeder
from app.seeders.initial_admin_seeder import InitialAdminSeeder
from app.seeders.offering_type_seeder import OfferingTypeSeeder


def seed_defaults(_: argparse.Namespace) -> None:
    with SessionLocal() as db:
        for message in OfferingTypeSeeder(db).run() + InitialAdminSeeder(db).run():
            print(message)


def seed_demo(args: argparse.Namespace) -> None:
    with SessionLocal() as db:
        for message in DemoDataSeeder(db, months=args.months).run(reset=args.reset):
            print(message)


def create_admin(args: argparse.Namespace) -> None:
    """Nenosiri linasomwa kutoka ADMIN_PASSWORD (kwa server) au linaombwa kwenye terminal."""
    password = os.environ.get("ADMIN_PASSWORD") or getpass.getpass("Nenosiri: ")
    problems = PasswordPolicy().problems(password, args.username)
    if problems:
        sys.exit(" ".join(problems))

    with SessionLocal() as db:
        repository = UserRepository(db)
        if repository.get_by_username(args.username):
            print(f"Mtumiaji '{args.username}' yupo tayari.")
            return
        repository.add(
            User(
                username=args.username,
                full_name=args.full_name,
                email=args.email,
                role=Role.SUPER_ADMIN.value,
                password_hash=PasswordHasher().hash(password),
            )
        )
        db.commit()
        print(f"Super Admin '{args.username}' ameundwa.")


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    commands = parser.add_subparsers(dest="command", required=True)

    commands.add_parser("seed-defaults", help="Aina za matoleo za mwanzo na Super Admin wa kwanza").set_defaults(handler=seed_defaults)

    demo = commands.add_parser("seed-demo", help="Jaza data ya demo")
    demo.add_argument("--reset", action="store_true", help="Futa data zote kwanza kisha jaza upya")
    demo.add_argument("--months", type=int, default=12)
    demo.set_defaults(handler=seed_demo)

    admin = commands.add_parser("create-admin", help="Unda Super Admin")
    admin.add_argument("username")
    admin.add_argument("--full-name", default="Msimamizi Mkuu")
    admin.add_argument("--email", default="")
    admin.set_defaults(handler=create_admin)

    args = parser.parse_args()
    args.handler(args)


if __name__ == "__main__":
    main()
