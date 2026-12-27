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
    from contracts.main import Brinebolt, findings


A, B, C, D, E = ["0x" + ch * 40 for ch in "abcde"]
TEXT = "Original testimony"


class TestState(unittest.TestCase):
    def setUp(self):
        gl.message.sender_address = A
        self.app = Brinebolt()
        self.app.records = {}


    def vote(self, *values):
        def reply(prompt):
            schema = json.loads(prompt.split("Schema: ")[1].split(" CONTEXT:")[0])
            return json.dumps(dict(zip(schema, values), quote="Original"))
        gl.nondet.exec_prompt = reply

    def state(self, key=A):
        return json.loads(self.app.inspect_record(key))

    def reject(self, method, *args):
        before = self.app.records.copy()
        with self.assertRaises(ValueError):
            method(*args)
        self.assertEqual(before, self.app.records)

    def test_unanchored(self):
        self.vote("OK")
        self.reject(findings, "test", [], "unrelated", {"check": ["OK"]})

    def test_invalid_label(self):
        self.vote("INVENTED")
        self.reject(findings, "test", [], TEXT, {"check": ["OK"]})

    def test_duel(self):
        self.app.host("Retrieve the key", 0)
        self.reject(self.app.compete, A, TEXT)
        gl.message.sender_address = B
        self.vote("WORKS", "FULL", "LEGAL", "ROBUST")
        self.app.compete(A, TEXT)
        self.reject(self.app.compete, A, TEXT)
        gl.message.sender_address = C
        self.vote("WORKS", "FULL", "LEGAL", "BASIC")
        self.app.compete(A, TEXT+" two")
        self.assertEqual(self.state("duel/"+A)["winner"], B)
        self.vote("SUSTAIN", "FATAL")
        self.app.challenge(A, TEXT)
        self.assertEqual(self.state("duel/"+A)["winner"], C)
        self.reject(self.app.challenge, A, TEXT)

    def test_inventory(self):
        self.vote("WORKS", "FULL", "EXTRA", "BASIC")
        self.app.attempt(0, 0, TEXT)
        self.assertEqual(self.state()["stage"], 0)
        self.reject(self.app.attempt, 1, 0, TEXT)
        self.vote("WORKS", "FULL", "LEGAL", "BASIC")
        for i in range(1,4):
            self.app.attempt(i, i, TEXT)
        self.assertEqual(self.state()["status"], "rescued")
