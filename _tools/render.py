"""Generate /en/ and keep both CSP hashes current. Requires Python 3 and lxml."""
import base64
import hashlib
import json
from pathlib import Path
import re
from lxml import html

ROOT = Path(__file__).resolve().parents[1]
FIELDS = {'data-label-en': 'aria-label', 'data-alt-en': 'alt',
          'data-title-en': 'title', 'data-content-en': 'content', 'data-href-en': 'href'}


def update_hash(source):
    # The hash covers the exact bytes between the script tags, including line breaks.
    [block] = re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S)
    json.loads(block)
    digest = base64.b64encode(hashlib.sha256(block.encode()).digest()).decode()
    source, count = re.subn(r"'sha256-[a-zA-Z0-9+/=]+'", f"'sha256-{digest}'", source)
    if count != 1:
        raise ValueError('Expected exactly one JSON-LD CSP hash')
    return source


def english(source):
    doc = html.document_fromstring(source)
    doc.set('lang', 'en')
    for node in doc.iter():
        if 'data-en' in node.attrib:
            if len(node):
                raise ValueError(f'Translate leaf elements only, line {node.sourceline}')
            node.text = node.attrib.pop('data-en')
        for field, attr in FIELDS.items():
            if field in node.attrib:
                node.set(attr, node.attrib.pop(field))
    doc.get_element_by_id('it').attrib.pop('aria-current', None)
    doc.get_element_by_id('en').set('aria-current', 'page')

    schema, = doc.xpath('//script[@type="application/ld+json"]')
    graph = json.loads(schema.text)
    nodes = {item['@type']: item for item in graph['@graph']}
    person, page = nodes['Person'], nodes['ProfilePage']
    person['jobTitle'] = ['Education researcher', 'Educator', 'Teacher']
    person['knowsAbout'] = ['Digital education', 'Media education', 'Social inclusion',
                            'Social network analysis', 'Wearable technologies', 'Data-informed education']
    person['alumniOf']['name'] = 'University of Modena and Reggio Emilia'
    person['description'] = page['description'] = doc.xpath('//meta[@name="description"]/@content')[0]
    page['name'] = doc.findtext('head/title')
    page['url'] = doc.xpath('//link[@rel="canonical"]/@href')[0]
    page['@id'] = page['url'] + '#profile'
    page['inLanguage'] = 'en'
    schema.text = '\n' + json.dumps(graph, ensure_ascii=False, indent=2) + '\n'
    result = html.tostring(doc, method='html', encoding='unicode', doctype='<!doctype html>')
    result = result.replace(' viewbox=', ' viewBox=').replace(' preserveaspectratio=', ' preserveAspectRatio=')
    return update_hash(result) + '\n'


if __name__ == '__main__':
    source = ROOT / 'index.html'
    target = ROOT / 'en' / 'index.html'
    italian = update_hash(source.read_text(encoding='utf-8'))
    translated = english(italian)
    target.parent.mkdir(exist_ok=True)
    source.write_text(italian, encoding='utf-8')
    target.write_text(translated, encoding='utf-8')
