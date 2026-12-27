"""Offline state tests. The oracle is scripted, not a GenVM emulator."""
import json
import sys
import unittest
from types import SimpleNamespace as NS
from unittest.mock import patch

gl = NS(Contract=object, public=NS(view=lambda f: f, write=lambda f: f),
        vm=NS(UserError=ValueError), message=NS(sender_address="owner"),
        nondet=NS(), eq_principle=NS(strict_eq=lambda f: f()))
with patch.dict(sys.modules, genlayer=NS(gl=gl, TreeMap=dict)):
    from contracts.main import Brinebolt, decide


class TestState(unittest.TestCase):
    def setUp(self):
        gl.message.sender_address = "owner"
        self.app = Brinebolt()
        self.app.records = {}

    def vote(self, label):
        gl.nondet.exec_prompt = lambda prompt: label

    def state(self, key="owner"):
        return json.loads(self.app.inspect_record(key))

    def reject(self, method, *args):
        before = self.app.records.copy()
        with self.assertRaises(ValueError):
            method(*args)
        self.assertEqual(before, self.app.records)

    def test_invalid_output(self):
        self.vote("invented")
        self.reject(decide, "test", "evidence", ["YES", "NO"])

    def test_rescue(self):
        for i in range(3):
            self.vote("PASS")
            self.app.attempt(i, i, "Physical action")
        self.assertEqual(self.state()["status"], "rescued")
        self.reject(self.app.attempt, 3, 4, "Unexpected move")
        self.app.restart(3)
        self.assertEqual(self.state(), {})

    def test_cost(self):
        self.vote("EXTRA")
        self.app.attempt(0, 0, "Use a crane")
        self.reject(self.app.attempt, 1, 0, "Reuse the hook")
        self.reject(self.app.attempt, 0, 1, "Old request")
        for i in (1, 2):
            self.vote("MISS")
            self.app.attempt(i, i, "Do nothing")
        self.assertEqual(self.state()["status"], "adrift")
