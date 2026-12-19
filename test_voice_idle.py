import unittest
from unittest.mock import Mock, patch

import server


class VoiceIdle(unittest.TestCase):
    def test_only_latest_timer_can_stop_worker(self):
        first, second = Mock(), Mock()
        worker = Mock()
        with patch.object(server, 'engine', worker), \
             patch.object(server, 'idle_timer', None), \
             patch.object(server, 'neural_voice'), \
             patch.object(server, 'Timer', side_effect=[first, second]) as timer, \
             patch.object(server, 'current_thread', side_effect=[first, second]):
            server.render_voice('ngoc_huyen', 'Một', 'one.wav')
            timer.assert_called_once_with(server.IDLE_SECONDS, server.expire_voice)
            first.start.assert_called_once()
            server.render_voice('ngoc_huyen', 'Hai', 'two.wav')
            first.cancel.assert_called_once()
            second.start.assert_called_once()
            server.expire_voice()
            worker.stdin.close.assert_not_called()
            server.expire_voice()
            worker.stdin.close.assert_called_once()
            worker.wait.assert_called_once_with(timeout=5)
            self.assertFalse(server.health()['voice_loaded'])
