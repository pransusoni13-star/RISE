"""Exercise the public Reel contract without accessing Apple or Instagram."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import unittest

from release_copy import APPLE_ID, STORE_URL, is_store_url, public_caption, verified_release


class ReleaseCopyTests(unittest.TestCase):
    def setUp(self):
        self.now = datetime.now(timezone.utc)
        self.state = dict(checkedAt=self.now.isoformat(), storeUrl=STORE_URL, appId=APPLE_ID,
                          country="ca", publicLive=True, listingIdentityVerified=True,
                          listingHttpStatus=200, price=0)
        self.copy = (
            "Which note went missing? 👀\n\n"
            "🥁 Tap four beats.\n📲 Get Rize: Daily Skill Missions free on the App Store. "
            f"A free account is required.\n{STORE_URL}\n\n"
            "💬 What did you hear?\n\n#RizeApp #Music #Rhythm #Practice #Drums"
        )

    def validate(self, caption, **changes):
        return public_caption({"socialCaptionAppStore": caption}, {**self.state, **changes})

    def test_owner_format(self):
        self.assertEqual(self.validate(self.copy), self.copy)
        self.assertEqual(public_caption({"socialCaption": self.copy}, self.state), self.copy)

    def test_timestamp_and_identity(self):
        self.assertTrue(verified_release(self.state, self.now))
        for age in (timedelta(seconds=-1), timedelta(hours=24, seconds=1)):
            self.assertFalse(verified_release(self.state, self.now + age))
        for change in [dict(checkedAt=None), dict(country="us"), dict(publicLive=False),
                       dict(appId=1), dict(listingHttpStatus=404),
                       dict(listingIdentityVerified=False, lookupCount=1, name="Another app")]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.validate(self.copy, **change)

    def test_exacts(self):
        self.assertTrue(is_store_url(f"https://apps.apple.com/ca/app/id{APPLE_ID}"))
        for wrong in [STORE_URL + "2", STORE_URL + "/another", STORE_URL.replace("https:", "http:"),
                      STORE_URL.replace("apps.apple.com", "apps.apple.com.example.com"),
                      STORE_URL.replace("/ca/", "/us/")]:
            self.assertFalse(is_store_url(wrong))
            with self.assertRaises(ValueError):
                self.validate(self.copy.replace(STORE_URL, wrong))

    def test_five_relevant_unique_tag_slots(self):
        for altered in [self.copy.replace(" #Drums", ""), self.copy + " #Sixth",
                        self.copy.replace("#Drums", "#music"), self.copy.replace("#Drums", "bad#Drums")]:
            with self.assertRaisesRegex(ValueError, "five distinct"):
                self.validate(altered)

    def test_reject_incomplete_or_misleading_copy(self):
        for altered in ["", self.copy.replace("📲", ""), self.copy.replace("💬", ""),
                        self.copy.replace("?", "."), self.copy.replace("account is required", "account"),
                        self.copy.replace("Daily Skill Missions", "Beta"), self.copy + " TestFlight",
                        self.copy + " https://example.com", self.copy + "x" * 2200]:
            with self.assertRaises(ValueError):
                self.validate(altered)
        for price in [None, 3.99]:
            with self.assertRaisesRegex(ValueError, "price"):
                self.validate(self.copy, price=price)

    def test_no_beta_or_disclosure_footers_in_new_video_renderers(self):
        for name in ("finish-local-3d-rize.py", "render-local-3d-rize.py", "portrait_mix.py"):
            src = Path(__file__).with_name(name).read_text(encoding="utf-8")
            self.assertNotIn("TestFlight", src)
            self.assertNotIn("Free iPhone beta", src)
            self.assertNotIn("captured before Build 43", src)
