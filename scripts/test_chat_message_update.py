"""Saving only the CLI session link of a message must succeed (2026-12-21/22: HTTP 500 on every CLI turn).

Runs the real route function from routers/chats.py with stand-ins for the database and events, using the standard library only:
    python3 scripts/test_chat_message_update.py
"""

import ast
import asyncio
import pathlib
import types
import unittest

SOURCE = pathlib.Path(__file__).resolve().parents[1] / 'backend/open_webui/routers/chats.py'


def load_route(namespace):
    tree = ast.parse(SOURCE.read_text())
    route = next(n for n in tree.body if isinstance(n, ast.AsyncFunctionDef) and n.name == 'update_chat_message_by_id')
    route.decorator_list = []
    route.args.defaults = []
    for argument in route.args.args:
        argument.annotation = None
    exec(compile(ast.Module([route], []), str(SOURCE), 'exec'), namespace)
    return namespace['update_chat_message_by_id']


def form(**values):
    fields = ('content', 'done', 'statusHistory', 'cliActivities', 'cliSessionId', 'cliTurnId')
    return types.SimpleNamespace(**{**dict.fromkeys(fields), **values})


class UpdateMessage(unittest.TestCase):
    def save(self, stored, **values):
        emitted, published = [], []
        chat = types.SimpleNamespace(user_id='u', chat={'history': {'messages': {'m': dict(stored)}}})

        class Chats:
            async def get_chat_by_id(self, *_, **__):
                return chat

            async def upsert_message_to_chat_by_id_and_message_id(self, _id, message_id, message):
                chat.chat['history']['messages'][message_id].update(message)
                return chat

        async def emit(event):
            emitted.append(event)

        async def get_event_emitter(*_):
            return emit

        async def publish_event(*_, **kwargs):
            published.append(kwargs)

        route = load_route(
            {
                'Chats': Chats(),
                'get_event_emitter': get_event_emitter,
                'publish_event': publish_event,
                'EVENTS': types.SimpleNamespace(MESSAGE_UPDATED='updated'),
                'ChatResponse': types.SimpleNamespace(model_validate=lambda c, **_: c),
            }
        )
        user = types.SimpleNamespace(id='u', role='user')
        asyncio.run(route(None, 'c', 'm', form(**values), user, None))
        return chat.chat['history']['messages']['m'], emitted[0]['data'], published[0]['data']

    def test_link_only_save_keeps_the_text(self):
        message, event, published = self.save({'content': 'the reply'}, cliSessionId='s', cliTurnId='t')
        self.assertEqual(message, {'content': 'the reply', 'cliSessionId': 's', 'cliTurnId': 't'})
        self.assertEqual(event['content'], 'the reply', 'the open page must not be blanked')
        self.assertEqual(published['content_preview'], 'the reply')

    def test_link_only_save_before_any_text(self):
        _, event, published = self.save({}, cliSessionId='s')
        self.assertEqual(event['content'], '')
        self.assertEqual(published['content_preview'], '')

    def test_text_save_is_unchanged(self):
        message, event, _ = self.save({'content': 'old'}, content='new', done=True)
        self.assertEqual((message['content'], event['content'], event['done']), ('new', 'new', True))


if __name__ == '__main__':
    unittest.main()
