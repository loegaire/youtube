#!/usr/bin/env python3
"""Authoring source for stage-plan-graphql.json (scene-compiler v4, SCALE).

Contract (references/scene-compiler.md):
  * one scene file per beat — the plan declares every beat explicitly;
  * 6-10 staged elements per block, every one a specialised component;
  * every beat reveals NEW material (a stamp, a line, a count, a peel);
  * stage strings come only from the block's VISUAL line or from researched
    plan_sources recorded alongside the block (facsimiles of the real reports,
    lab pages, and advisories fetched 2026-12-08).

`stage-plan-graphql.json` is generated from this file:
    python3 tools/author_plan_graphql.py
"""
from __future__ import annotations

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SCRIPT = "../portswigger-series/scripts/graphql/script.md"

# --------------------------------------------------------------------- layouts


def rows(*spec, top=-430.0, gap=14.0, width=1740.0):
    """rows((n, h), ...) -> list of frames, top-down, evenly split per row."""
    out, y = [], top
    for count, hh in spec:
        g = 16.0
        w = (width - g * (count - 1)) / count
        for i in range(count):
            out.append({
                "x": round(-width / 2 + i * (w + g) + w / 2, 1),
                "y": round(y + hh / 2, 1),
                "w": round(w, 1),
                "h": round(hh, 1),
            })
        y += hh + gap
    return out


LAYOUTS = {
    "b01": rows((2, 300), (2, 240), (3, 178)),
    "b02": rows((4, 290), (4, 186)),
    "b03": rows((1, 232), (2, 240), (3, 150)),
    "b04": rows((1, 106), (1, 206), (4, 142)),
    "b05": rows((1, 250), (3, 200), (3, 178)),
    "b06": rows((2, 300), (3, 200), (2, 170)),
    "b07": rows((2, 280), (3, 200), (2, 180)),
    "b08": rows((1, 420), (5, 168)),
    "b09": rows((2, 300), (4, 200)),
    "b10": rows((2, 290), (2, 210), (3, 170)),
    "b11": rows((2, 250), (2, 220), (2, 152)),
    "b12": rows((2, 290), (3, 210), (2, 162)),
    "b13": rows((2, 286), (3, 190), (2, 160)),
    "b14": rows((1, 420), (5, 168)),
    "b15": rows((2, 290), (3, 200), (2, 170)),
    "b16": rows((1, 300), (2, 230), (3, 160)),
    "b17": rows((1, 130), (2, 280), (3, 150)),
    "b18": rows((1, 140), (2, 330), (3, 152)),
    "b19": rows((1, 240), (2, 240), (3, 152)),
}

# ------------------------------------------------------------------- step sets


def el(eid, typ, data, steps):
    return {"id": eid, "type": typ, "data": data, "steps": steps}


LAB5 = [("title", "reveal"), ("blurb", "reveal"), ("cta", "stamp")]

# ------------------------------------------------------------------- sources
# Fetched 2026-12-08 before the plan was written; `evidence` strings are quoted
# passages from the named page (provenance corpus).

TOPIC = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "GraphQL API vulnerabilities",
    "author": "PortSwigger",
    "date": "2023",
    "url": "https://portswigger.net/web-security/graphql",
    "evidence": [
        "If you send `query{__typename}` to any GraphQL endpoint, it will include the string `{\"data\": {\"__typename\": \"query\"}}` somewhere in its response.",
        "The query works because every GraphQL endpoint has a reserved field called `__typename` that returns the queried object's type as a string.",
        "GraphQL services often use similar endpoint suffixes.",
        "- `/graphql` - `/api` - `/api/graphql` - `/graphql/api` - `/graphql/graphql`",
        "To use introspection to discover schema information, query the `__schema` field. This field is available on the root type of all queries.",
        "You can probe for introspection using the following simple query. If introspection is enabled, the response returns the names of all available queries.",
        "{ \"query\": \"{__schema{queryType{name}}}\" }",
        "query IntrospectionQuery { __schema { queryType { name } mutationType { name } subscriptionType { name } types { ...FullType } directives { name description args { ...InputValue } onOperation } } }",
        "If introspection is enabled but the above query doesn't run, try removing the `onOperation`, `onFragment`, and `onField` directives from the query structure.",
        "Even if introspection is entirely disabled, you can sometimes use suggestions to glean information on an API's structure.",
        "Suggestions are a feature of the Apollo GraphQL platform in which the server can suggest query amendments in error messages.",
        "There is no entry for 'productInfo'. Did you mean 'productInformation' instead?",
        "Clairvoyance is a tool that uses suggestions to automatically recover all or part of a GraphQL schema, even when introspection is disabled.",
        "In Apollo Server v4 and above, you can disable suggestions using the `hideSchemaDetailsFromClientErrors` option.",
        "If you cannot get introspection queries to run for the API you are testing, try inserting a special character after the `__schema` keyword.",
        "When developers disable introspection, they could use a regex to exclude the `__schema` keyword in queries. You should try characters like spaces, new lines and commas, as they are ignored by GraphQL but not by flawed regex.",
        "if the developer has only excluded `__schema{`, then the below introspection query would not be excluded.",
        "query{__schema {queryType{name}}}",
        "Ordinarily, GraphQL objects can't contain multiple properties with the same name. Aliases enable you to bypass this restriction by explicitly naming the properties you want the API to return.",
        "They can also be used to brute force a GraphQL endpoint.",
        "Some rate limiters work based on the number of HTTP requests received rather than the number of operations performed on the endpoint.",
        "Because aliases effectively enable you to send multiple queries in a single HTTP message, they can bypass this restriction.",
        "query isValidDiscount($code: Int) { isValidDiscount(code:$code){ valid } isValidDiscount2:isValidDiscount(code:$code){ valid } isValidDiscount3:isValidDiscount(code:$code){ valid } }",
        "CSRF vulnerabilities can arise where a GraphQL endpoint does not validate the content type of the requests sent to it and no CSRF tokens are implemented.",
        "POST requests that use a content type of `application/json` are secure against forgery as long as the content type is validated.",
        "However, alternative methods such as GET, or any request that has a content type of `x-www-form-urlencoded`, can be sent by a browser and so may leave users vulnerable to attack if the endpoint accepts these requests.",
        "It is best practice for production GraphQL endpoints to only accept POST requests that have a content-type of `application/json`, as this helps to protect against CSRF vulnerabilities.",
        "If your API is not intended for use by the general public, disable introspection on it.",
        "Make sure that suggestions are disabled.",
        "Configure operation limits. Operation limits enable you to configure the maximum number of unique fields, aliases, and root fields that your API can accept.",
        "GraphQL vulnerabilities generally arise due to implementation and design flaws. For example, the introspection feature may be left active, enabling attackers to query the API in order to glean information about its schema.",
        "Vulnerable GraphQL APIs can also lead to information disclosure issues.",
    ],
}

LAB_BRUTE = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Bypassing GraphQL brute force protections",
    "author": "PortSwigger",
    "date": "2023",
    "url": "https://portswigger.net/web-security/graphql/lab-graphql-brute-force-protection-bypass",
    "evidence": [
        "The user login mechanism for this lab is powered by a GraphQL API. The API endpoint has a rate limiter that returns an error if it receives too many requests from the same origin in a short space of time.",
        "To solve the lab, brute force the login mechanism to sign in as `carlos`. Use the list of authentication lab passwords as your password source.",
        "This lab requires you to craft a large request that uses aliases to send multiple login attempts at the same time.",
        "The below example JavaScript builds a list of aliases corresponding to our list of authentication lab passwords",
        "123456,password,12345678,qwerty,123456789,12345,1234,111111,1234567,dragon,123123,baseball,abc123,football,monkey,letmein,shadow,master",
        "bruteforce$index:login(input:{password: \"$password\", username: \"carlos\"}) { token success }",
        "attempt some further login requests with incorrect credentials. Note that after a short period of time the API starts to return a rate limit error.",
        "Send the request. You should see that the response for each alias contains a different result.",
        "Copy the token value from the response for the correct password and use it to log in as carlos.",
    ],
}

LAB_PRIVATE = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Accessing private GraphQL posts",
    "author": "PortSwigger",
    "date": "2023",
    "url": "https://portswigger.net/web-security/graphql/lab-graphql-reading-private-posts",
    "evidence": [
        "The blog page for this lab contains a hidden blog post that has a secret password. To solve the lab, find the hidden blog post and enter the password.",
        "Blog posts are retrieved using a GraphQL query.",
        "In the response to the GraphQL query, each blog post has its own sequential `id`.",
        "Blog post `id` 3 is missing from the list. This indicates that there is a hidden blog post.",
        "Find the `POST /graphql/v1` request. Right-click it and select **Send to Repeater**.",
        "select **GraphQL > Set introspection query** to insert an introspection query into the request body.",
        "Notice in the response that the `BlogPost` type has a `postPassword` field available.",
        "In the **Variables** panel, modify the `id` variable to 3 (the ID of the hidden blog post).",
        "In the **Query** panel, add the `postPassword` field to the query.",
        "Copy the contents of the response's `postPassword` field and paste them into the **Submit solution** dialog to solve the lab.",
    ],
}

LAB_FIELDS = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Accidental exposure of private GraphQL fields",
    "author": "PortSwigger",
    "date": "2023",
    "url": "https://portswigger.net/web-security/graphql/lab-graphql-accidental-field-exposure",
    "evidence": [
        "The user management functions for this lab are powered by a GraphQL endpoint. The lab contains an access control vulnerability whereby you can induce the API to reveal user credential fields.",
        "To solve the lab, sign in as the administrator and delete the username `carlos`.",
        "notice that the login attempt is sent as a GraphQL mutation containing a username and password.",
        "Right-click the message and select **GraphQL > Save GraphQL queries to site map**.",
        "Go to **Target > Site map** and review the GraphQL queries.",
        "There is a `getUser` query that returns a user's username and password.",
        "This query fetches the relevant user information via a direct reference to an `id` number.",
        "Notice that the default `id` value of `0` doesn't return a user.",
        "In this case, the administrator's ID is `1`.",
        "Log in using the administrator's credentials, then go to the admin panel and delete the user `carlos`.",
    ],
}

LAB_ENDPOINT = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Finding a hidden GraphQL endpoint",
    "author": "PortSwigger",
    "date": "2023",
    "url": "https://portswigger.net/web-security/graphql/lab-graphql-find-the-endpoint",
    "evidence": [
        "The user management functions for this lab are powered by a hidden GraphQL endpoint. You won't be able to find this endpoint by simply clicking pages in the site. The endpoint also has some defenses against introspection.",
        "To solve the lab, find the hidden endpoint and delete `carlos`.",
        "Note that when you send a GET request to `/api` the response contains a \"Query not present\" error. This hints that there may be a GraphQL endpoint responding to GET requests at this location.",
        "Amend the request to contain a universal query. Note that, because the endpoint is responding to GET requests, you need to send the query as a URL parameter.",
        "/api?query=query{__typename}",
        "Notice that the response confirms that this is a GraphQL endpoint:",
        "Overcome the introspection defenses",
        "Send a new request with a URL-encoded introspection query as a query parameter.",
        "Modify the query to include a newline character after `__schema` and resend.",
        "This is because the server is configured to exclude queries matching the regex `\"__schema{\"`, which the query no longer matches even though it is still a valid introspection query.",
        "Now that you have the schema, you can use it to find the appropriate mutation and delete carlos.",
        "deleteOrganizationUser",
    ],
}

LAB_CSRF = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Performing CSRF exploits over GraphQL",
    "author": "PortSwigger",
    "date": "2023",
    "url": "https://portswigger.net/web-security/graphql/lab-graphql-csrf-via-graphql-api",
    "evidence": [
        "The user management functions for this lab are powered by a GraphQL endpoint. The endpoint accepts requests with a content-type of `x-www-form-urlencoded` and is therefore vulnerable to cross-site request forgery (CSRF) attacks.",
        "This indicates that you can reuse a session cookie to send multiple requests.",
        "Convert the request into a POST request with a `Content-Type` of `x-www-form-urlencoded`.",
        "Notice that the mutation request body has been deleted. Add the request body back in with URL encoding.",
        "query=%0A++++mutation+changeEmail%28%24input%3A+ChangeEmailInput%21%29+%7B%0A++++++++changeEmail%28input%3A+%24input%29",
        "Right-click the request and select **Engagement tools > Generate CSRF PoC**.",
        "Deliver the exploit to the victim and check that the email has changed.",
    ],
}

H1_291531 = {
    "publisher": "HackerOne",
    "title": "Introspection query leaks sensitive graphql system information.",
    "author": "zuriel",
    "date": "18 November 2017",
    "url": "https://hackerone.com/reports/291531",
    "evidence": [
        "Introspection query leaks sensitive graphql system information.",
        "submitted_at 2017-11-18T16:58:42.150Z",
        "disclosed_at 2017-11-22T06:29:35.128Z",
        "state Closed substate duplicate",
        "An interospection system can completely reveal the backend system defined by developers inluding arguments,fields,types,descriptions,deprecated status of types and so on.",
        "In our case graphql is implemented as an endpoint to retrieve sensitive data like user information, payout preferences, program policies, team settings etc.",
        "Revealing the schema of the entire backend will serve as an attack ground for attackers in order to craft graphql queries that can retrieve fields that are normally not meant to be accessed by users.",
        "Deprecated Nodes could still be queried at root level",
        "query {team(handle:\"security\"){id,_id,about,base_bounty,bug_count}}",
        "sla_failed_count,sla_missed_count",
        "Additional Fields of Nodes can be disclosed",
        "hackerone.com/graphql",
    ],
}

H1_435066 = {
    "publisher": "HackerOne",
    "title": "SQL injection in GraphQL endpoint through embedded_submission_form_uuid parameter",
    "author": "jobert",
    "date": "6 November 2018",
    "url": "https://hackerone.com/reports/435066",
    "evidence": [
        "SQL injection in GraphQL endpoint through embedded_submission_form_uuid parameter",
        "severity critical score 10.0",
        "submitted_at 2018-11-06T16:52:08.233Z",
        "reporter jobert",
        "disclosed_at 2018-11-30T01:26:39.932Z",
        "The `embedded_submission_form_uuid` parameter in the `/graphql` endpoint is vulnerable to a SQL injection.",
        "curl -X POST https://hackerone.com/graphql?embedded_submission_form_uuid=1%27%3BSELECT%201%3BSELECT%20pg_sleep(5)%3B--%27",
        "0% cpu 5.726 total",
        "0% cpu 10.557 total",
        "The SQL injections seems to be executing in the context of the `secure` schema, so impact is currently unknown.",
        "new_parameters.each do |key, value|",
        "safe_query += \"SET SESSION #{key} TO #{value};\"",
        "connection.query(safe_query)",
        "The `public` schema, which is where all the data resides and what we call the `secure` schema.",
        "The latter is a set of derived views from the `public` schema that returns data based on the currently signed in user",
        "By default, GraphQL queries the `secure` schema.",
        "November 6th, 2018 12:42p A hot fix for the security vulnerability was released",
        "Investigation was concluded and determined that the vulnerability was not exploited",
        "We have determine that the vulnerability was not exploited.",
        "Input fields are properly sanitized. However, GraphQL parameters, were not.",
        "GraphQL queries secure by default",
    ],
}

CVE = {
    "publisher": "GitHub Advisory Database · NVD",
    "title": "GraphQL Java does not properly consider ExecutableNormalizedFields (ENFs) as part of preventing denial of service",
    "author": "National Vulnerability Database",
    "date": "30 July 2024",
    "url": "https://github.com/advisories/GHSA-h9mq-f6q5-6c8m",
    "evidence": [
        "GraphQL Java does not properly consider ExecutableNormalizedFields (ENFs) as part of preventing denial of service",
        "CVE-2024-40094",
        "Published on Jul 30, 2024",
        "High severity 8.7",
        "Affected versions < 19.11 >= 20.0, < 20.9 >= 21.0, < 21.5",
        "Patched versions 19.11 20.9 21.5",
        "GraphQL Java (aka graphql-java) before 21.5 does not properly consider ExecutableNormalizedFields (ENFs) as part of preventing denial of service via introspection queries. 20.9 and 19.11 are also fixed versions.",
        "Patched by versions 21.5, 20.9, 19.11",
        "Availability High",
        "graphql-java",
    ],
}

BATCH = {
    "publisher": "Checkmarx · Imperva · OWASP",
    "title": "GraphQL batching and rate limiting",
    "author": "Checkmarx, Imperva",
    "date": "21 December 2022",
    "url": "https://checkmarx.com/blog/didnt-notice-your-rate-limiting-graphql-batching-attack",
    "evidence": [
        "Didn't Notice Your Rate Limiting: GraphQL Batching Attack",
        "December 21, 2022",
        "Some GraphQL servers took flexibility a step further offering the ability to batch operations in a single HTTP request.",
        "In this article, we will discuss how allowing multiple queries or requesting multiple object instances in a single network call can be abused leading to massive data leaks or Denial of Service (DoS).",
        "Alternatively, Aliases can be used to get (query) several instances of the same object type",
        "GraphQL Vulnerabilities and Common Attacks: Seen in the Wild",
        "GraphQL supports query batching, which allows you to take a series of queries and send them in one shot. This means that one HTTP request contains several GraphQL queries, while the process in the backend is one after the other.",
        "The example below, shows a request with an array-based batching, where the same query is being called several times:",
        "GraphQL Cheat Sheet",
        "Expensive queries will lead to Denial of Service (DoS), so add checks to limit or prevent queries that are too expensive.",
        "GraphQL batching attack",
    ],
}

# ============================================================================ 01
B01 = {
    "part": 1, "zone": "FULL", "layout": "b01",
    "name": "Cold open: one request, one hundred login attempts",
    "context": "POST /graphql · 1 request · 100 aliases · 429 Too Many Requests",
    "elements": [
        el("alias", "AliasBatch", {
            "title": "one mutation, one hundred aliases",
            "header": "POST /graphql",
            "aliasPrefix": "bruteforce",
            "body": "login(input:{password:\"$password\", username:\"carlos\"}) { token success }",
            "passwords": ["123456", "password", "12345678", "qwerty", "letmein"],
            "total": 100,
            "footer": "one request, one hundred results",
        }, [("alias.0", "reveal"), ("alias.1", "reveal"), ("alias.2", "sweep"),
            ("alias.3", "reveal"), ("alias.4", "pulse")]),
        el("console", "QueryConsole", {
            "title": "mutation",
            "request": [
                "POST /graphql",
                "mutation {",
                "  bruteforce0: login(input:{password:\"123456\", username:\"carlos\"}) { token success }",
                "  bruteforce99: login(input:{password:\"letmein\", username:\"carlos\"}) { token success }",
                "}",
            ],
            "response": [
                "\"bruteforce0\": { \"success\": false }",
                "\"bruteforce99\": { \"success\": true, \"token\": \"***\" }",
            ],
            "status": "200",
        }, [("req.0", "type"), ("req.2", "type"), ("req.3", "type"), ("resp.0", "reveal"),
            ("resp.1", "stamp"), ("status", "stamp")]),
        el("status", "StatusTable", {
            "caption": "single attempts vs the batch",
            "rows": [
                {"method": "POST", "path": "/login", "status": "429", "note": "Too Many Requests"},
                {"method": "POST", "path": "/login", "status": "429", "note": "Retry later"},
                {"method": "POST", "path": "/graphql", "status": "200", "note": "one request"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "pulse"), ("table", "sweep")]),
        el("count", "CounterBoard", {
            "title": "what the limiter counted",
            "stats": [
                {"label": "requests", "from": 0, "to": 1},
                {"label": "operations", "from": 0, "to": 100},
                {"label": "rate limits", "from": 100, "to": 0},
            ],
        }, [("count.0", "count"), ("count.1", "count"), ("count.2", "stamp")]),
        el("lab", "LabCard", {
            "title": "Lab: Bypassing GraphQL brute force protections",
            "difficulty": "GRAPHQL",
            "blurb": "The user login mechanism for this lab is powered by a GraphQL API. The API endpoint has a rate limiter that returns an error if it receives too many requests from the same origin in a short space of time.",
            "creds": "carlos",
            "cta": "one HTTP request",
        }, [("title", "reveal"), ("blurb", "reveal"), ("creds", "wipe"), ("cta", "snap")]),
        el("hist", "HttpHistory", {
            "caption": "proxy · HTTP history",
            "rows": [
                {"method": "POST", "path": "/login", "status": "429", "note": "single attempt"},
                {"method": "POST", "path": "/login", "status": "429", "note": "single attempt"},
                {"method": "POST", "path": "/graphql", "status": "200", "note": "hundred aliases"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("actors", "ActorGraph", {
            "title": "who counts the requests",
            "actors": [
                {"id": "browser", "label": "browser", "sub": "one HTTP request", "tone": "mint"},
                {"id": "limit", "label": "rate limiter", "sub": "counts HTTP requests", "tone": "amber"},
                {"id": "graphql", "label": "/graphql", "sub": "executes aliases", "tone": "coral"},
            ],
            "edges": [
                {"from": "browser", "to": "limit", "label": "counted once"},
                {"from": "browser", "to": "graphql", "label": "hundred operations", "flag": True},
            ],
        }, [("actor.0", "reveal"), ("actor.1", "slide"), ("actor.2", "reveal"),
            ("edge.0", "reveal"), ("edge.1", "stamp")]),
    ],
    "flow": [("alias", 5), ("console", 4), ("count", 3), ("status", 3), ("lab", 4), ("hist", 3), ("actors", 4)],
    "plan_sources": [LAB_BRUTE, TOPIC],
}

# ============================================================================ 02
B02 = {
    "part": 1, "zone": "FULL", "layout": "b02",
    "name": "Real-world impact: HackerOne introspection, HackerOne SQLi, graphql-java DoS",
    "context": "18 November 2017 · 6 November 2018 · 30 July 2024",
    "elements": [
        el("a291", "ArticleCard", {
            "source": "HackerOne",
            "date": "18 November 2017",
            "kicker": "HACKERONE REPORT · 291531",
            "headline": "Introspection query leaks sensitive graphql system information.",
            "lines": [
                "An interospection system can completely reveal the backend system defined by developers inluding arguments,fields,types,descriptions,deprecated status of types",
                "Deprecated Nodes could still be queried at root level",
                "query {team(handle:\"security\"){id,_id,about,base_bounty,bug_count}}",
            ],
        }, [("masthead", "stamp"), ("date", "wipe"), ("headline", "reveal"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("a435", "ArticleCard", {
            "source": "HackerOne",
            "date": "6 November 2018",
            "kicker": "HACKERONE REPORT · 435066",
            "headline": "SQL injection in GraphQL endpoint through embedded_submission_form_uuid parameter",
            "lines": [
                "The embedded_submission_form_uuid parameter in the /graphql endpoint is vulnerable to a SQL injection.",
                "The SQL injections seems to be executing in the context of the secure schema, so impact is currently unknown.",
                "severity critical score 10.0",
            ],
        }, [("masthead", "stamp"), ("date", "wipe"), ("headline", "reveal"), ("line.0", "reveal"), ("line.2", "stamp")]),
        el("cve", "VendorNotice", {
            "vendor": "NVD",
            "title": "CVE-2024-40094 · ExecutableNormalizedFields",
            "date": "30 July 2024",
            "lines": [
                "graphql-java before 21.5 does not properly consider ExecutableNormalizedFields as part of preventing denial of service via introspection queries",
                "fixed 21.5 / 20.9 / 19.11",
            ],
        }, [("title", "reveal"), ("date", "wipe"), ("line.0", "reveal"), ("line.1", "stamp")]),
        el("tl", "TimelineBand", {
            "caption": "disclosure order",
            "events": [
                {"date": "18 November 2017", "label": "HackerOne #291531", "sub": "introspection"},
                {"date": "6 November 2018", "label": "HackerOne #435066", "sub": "SQL injection"},
                {"date": "30 July 2024", "label": "CVE-2024-40094", "sub": "graphql-java before 21.5"},
            ],
        }, [("axis", "sweep"), ("card.0", "reveal"), ("card.1", "pulse"), ("card.2", "stamp")]),
        el("src", "SourceRail", {
            "title": "disclosures",
            "sources": [
                {"name": "HackerOne", "date": "18 November 2017", "tag": "291531"},
                {"name": "HackerOne", "date": "6 November 2018", "tag": "435066"},
                {"name": "NVD", "date": "30 July 2024", "tag": "CVE-2024-40094"},
            ],
        }, [("src.0", "reveal"), ("src.1", "reveal"), ("src.2", "stamp")]),
        el("atk", "AttackCard", {
            "name": "SQL injection in GraphQL endpoint",
            "severity": "critical 10.0",
            "precondition": "embedded_submission_form_uuid parameter",
            "impact": "SET SESSION statement",
            "key": "10.0",
        }, [("name", "reveal"), ("severity", "stamp"), ("precondition", "reveal"), ("impact", "peel")]),
        el("claim", "ClaimTable", {
            "title": "what introspection leaked",
            "rows": [
                {"claim": "introspection", "value": "sla_failed_count", "trust": "bad"},
                {"claim": "root level", "value": "Deprecated Nodes could still be queried at root level", "trust": "bad"},
                {"claim": "deprecated status", "value": "deprecated status of types", "trust": "warn"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("claims", "sweep")]),
        el("meter", "ImpactMeter", {
            "title": "how far each reached",
            "bars": [
                {"label": "introspection", "value": 0.55, "display": "schema", "note": "291531"},
                {"label": "SQL injection", "value": 0.95, "display": "10.0", "note": "435066"},
                {"label": "graphql-java", "value": 0.7, "display": "ENF", "note": "CVE-2024-40094"},
            ],
        }, [("bar.0", "reveal"), ("bar.1", "count"), ("bar.2", "reveal")]),
    ],
    "flow": [("a291", 6), ("a435", 6), ("cve", 5), ("tl", 4), ("claim", 3), ("meter", 3), ("src", 3), ("atk", 4)],
    "plan_sources": [H1_291531, H1_435066, CVE, TOPIC],
}

# ============================================================================ 03
B03 = {
    "part": 1, "zone": "L/R SPLIT", "layout": "b03",
    "name": "Building The GraphQL Request Path and the no-menu restaurant",
    "context": "query + variables · one endpoint · validate · resolver · database",
    "elements": [
        el("path", "RequestPath", {
            "title": "The GraphQL Request Path",
            "nodes": [
                {"label": "query + variables", "sub": "one endpoint", "tone": "mint"},
                {"label": "single endpoint /graphql", "sub": "POST /graphql", "tone": "amber"},
                {"label": "validate against schema", "sub": "__schema", "tone": "amber"},
                {"label": "resolver", "sub": "fetch data", "tone": "mint"},
                {"label": "database", "sub": "product", "tone": "coral"},
            ],
            "sats": [
                {"label": "__schema", "at": 2, "sub": "satellite"},
                {"label": "suggestions", "at": 2, "sub": "error output"},
            ],
        }, [("node.0", "reveal"), ("node.1", "slide"), ("node.2", "reveal"), ("node.3", "reveal"),
            ("node.4", "stamp"), ("sat.0", "pulse"), ("sat.1", "pulse")]),
        el("menu", "MenuBoard", {
            "title": "the diner writes the order",
            "order": ["{ product(id:1){ name price } }", "a diner writing an order on a blank card", "the kitchen reads it against an ingredient list"],
            "kitchen": [
                {"name": "name", "available": True},
                {"name": "price", "available": True},
                {"name": "postPassword", "available": False},
                {"name": "password", "available": False},
            ],
            "caption": "a diner writing an order on a blank card",
        }, [("order", "type"), ("item.0", "reveal"), ("item.1", "reveal"), ("item.2", "pulse"), ("item.3", "stamp")]),
        el("console", "QueryConsole", {
            "title": "one request, one typed response",
            "request": [
                "POST /graphql",
                "{\"query\":\"{ product(id:1){ name price } }\"}",
            ],
            "response": [
                "{\"data\":{\"product\":{\"name\":\"Camera\",\"price\":1299}}}",
            ],
            "status": "200",
        }, [("req.0", "type"), ("req.1", "type"), ("resp.0", "reveal"), ("status", "stamp")]),
        el("steps", "StepLadder", {
            "title": "request path",
            "steps": [
                {"n": "1", "label": "parse the query string"},
                {"n": "2", "label": "validate against the schema"},
                {"n": "3", "label": "call resolvers that fetch data"},
                {"n": "4", "label": "assemble the response", "flag": True},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "stamp")]),
        el("lanes", "FlowLanes", {
            "left": {"title": "request", "tone": "amber", "lines": ["POST /graphql", "{\"query\":\"{ product(id:1){ name price } }\"}"]},
            "right": {"title": "response", "tone": "mint", "lines": ["{\"data\":{\"product\":{\"name\":\"Camera\",\"price\":1299}}}"]},
        }, [("left.0", "reveal"), ("left.1", "reveal"), ("right.0", "reveal"), ("right.1", "reveal"), ("right.2", "stamp")]),
        el("journey", "TokenJourney", {
            "title": "POST /graphql",
            "stops": [
                {"label": "query string", "tone": "mint"},
                {"label": "variables", "tone": "mint"},
                {"label": "operation name", "tone": "amber"},
                {"label": "schema", "tone": "amber"},
                {"label": "resolvers", "tone": "coral"},
            ],
        }, [("stop.0", "reveal"), ("stop.1", "reveal"), ("stop.2", "reveal"), ("stop.3", "reveal"), ("stop.4", "stamp")]),
    ],
    "flow": [("path", 6), ("menu", 4), ("console", 4), ("steps", 4), ("lanes", 3), ("journey", 3)],
    "plan_sources": [TOPIC],
}

# ============================================================================ 04
B04 = {
    "part": 1, "zone": "LOWER THIRD", "layout": "b04",
    "name": "Three properties, three labs",
    "context": "single endpoint · self-describing schema · many operations",
    "elements": [
        el("band", "RuleBanner", {
            "tag": "lower third",
            "text": "One endpoint, a self-describing schema, and many operations per request",
            "source": "Lower-third strip",
        }, [("text", "type"), ("source", "reveal")]),
        el("path", "RequestPath", {
            "title": "The GraphQL Request Path",
            "nodes": [
                {"label": "single endpoint", "sub": "discovery", "tone": "amber"},
                {"label": "schema", "sub": "introspection", "tone": "amber"},
                {"label": "resolvers", "sub": "arguments", "tone": "mint"},
            ],
            "sats": [{"label": "many operations", "at": 0, "sub": "aliases and CSRF"}],
        }, [("node.0", "reveal"), ("node.1", "pulse"), ("node.2", "reveal"), ("sat.0", "stamp")]),
        el("anno", "AnnotationLayer", {
            "title": "three chips pointing at pipeline nodes",
            "anchor": "single endpoint -> discovery",
            "notes": [
                {"key": "single endpoint", "text": "discovery"},
                {"key": "schema", "text": "introspection and suggestions"},
                {"key": "many operations", "text": "aliases and CSRF", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "reveal"), ("note.1", "reveal"), ("note.2", "pulse")]),
        el("dance", "DanceBand", {
            "title": "three properties",
            "nodes": ["one endpoint", "schema", "many operations"],
            "flaws": [{"at": 1, "label": "introspection and suggestions"}],
        }, [("node.0", "reveal"), ("node.1", "reveal"), ("node.2", "reveal"), ("flaw.0", "pulse"), ("band", "sweep")]),
        el("check", "Checklist", {
            "title": "three chips pointing at pipeline nodes",
            "rows": [
                {"text": "single endpoint -> discovery"},
                {"text": "schema -> introspection and suggestions"},
                {"text": "many operations -> aliases and CSRF"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("steps", "StepLadder", {
            "title": "One endpoint, a self-describing schema, and many operations per request",
            "steps": [
                {"n": "1", "label": "single endpoint"},
                {"n": "2", "label": "self-describing schema"},
                {"n": "3", "label": "many operations per request", "flag": True},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "stamp")]),
    ],
    "flow": [("band", 2), ("path", 3), ("dance", 2), ("check", 2), ("anno", 3), ("steps", 2)],
    "plan_sources": [TOPIC],
}

# ============================================================================ 05
B05 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b05",
    "name": "Fingerprinting a GraphQL endpoint",
    "context": "/graphql · /api · /graphql/v1 · /api/graphql",
    "elements": [
        el("probe", "EndpointProbe", {
            "title": "candidate path list",
            "paths": [
                {"path": "/graphql", "code": "200", "note": "universal query accepted", "hit": True},
                {"path": "/api", "code": "400", "note": "Query not present"},
                {"path": "/graphql/v1", "code": "400", "note": "Query not present"},
                {"path": "/api/graphql", "code": "400", "note": "Query not present"},
            ],
            "footer": "400 \"Query not present\"",
        }, [("path.0", "reveal"), ("path.1", "reveal"), ("path.2", "reveal"), ("path.3", "stamp")]),
        el("console", "QueryConsole", {
            "title": "the universal query",
            "request": ["{\"query\":\"{__typename}\"}"],
            "response": ["{\"data\":{\"__typename\":\"query\"}}"],
            "status": "200",
        }, [("req.0", "type"), ("resp.0", "reveal"), ("status", "stamp")]),
        el("probes", "ProbeTable", {
            "title": "verified probe results",
            "probes": [
                {"probe": "GET /api", "code": "400", "note": "Query not present"},
                {"probe": "GET /api?query=query{__typename}", "code": "200", "note": "data __typename query"},
            ],
            "footer": "200 {\"data\":{\"__typename\":\"query\"}}",
        }, [("probe.0", "reveal"), ("probe.1", "stamp")]),
        el("hdr", "HeaderInspector", {
            "title": "methods that work",
            "pairs": [
                {"k": "Content-Type", "v": "application/json"},
                {"k": "Content-Type", "v": "application/x-www-form-urlencoded"},
                {"k": "GET", "v": "?query="},
            ],
        }, [("pair.0", "reveal"), ("pair.1", "reveal"), ("pair.2", "stamp")]),
        el("url", "UrlInspector", {
            "title": "universal query in the URL",
            "url": "GET /api?query=query{__typename}",
            "parts": [
                {"label": "PATH", "value": "/api"},
                {"label": "QUERY", "value": "query{__typename}"},
                {"label": "FIELD", "value": "__typename"},
            ],
        }, [("url", "wipe"), ("part.0", "reveal"), ("part.1", "reveal"), ("part.2", "stamp")]),
        el("exch", "BrowserExchange", {
            "url": "GET /api?query=query{__typename}",
            "method": "GET",
            "path": "/api",
            "request": ["query{__typename}"],
            "status": "200",
            "response": ["{\"data\":{\"__typename\":\"query\"}}"],
        }, [("url", "wipe"), ("request.0", "type"), ("status", "stamp"), ("response.0", "reveal")]),
        el("status", "StatusTable", {
            "caption": "methods strip",
            "rows": [
                {"method": "POST", "path": "/graphql", "status": "200", "note": "application/json"},
                {"method": "POST", "path": "/graphql", "status": "200", "note": "x-www-form-urlencoded"},
                {"method": "GET", "path": "/api", "status": "400", "note": "Query not present"},
            ],
        }, [("row.0", "reveal"), ("row.1", "pulse"), ("row.2", "reveal")]),
    ],
    "flow": [("probe", 5), ("console", 3), ("probes", 3), ("url", 3), ("hdr", 3), ("status", 3), ("exch", 3)],
    "plan_sources": [TOPIC, LAB_ENDPOINT],
}

# ============================================================================ 06
B06 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b06",
    "name": "Walkthrough: Finding a hidden GraphQL endpoint",
    "context": "PortSwigger · GET /api · regex __schema{ · deleteOrganizationUser",
    "elements": [
        el("lab", "LabCard", {
            "title": "Lab: Finding a hidden GraphQL endpoint",
            "difficulty": "GRAPHQL",
            "blurb": "The user management functions for this lab are powered by a hidden GraphQL endpoint. You won't be able to find this endpoint by simply clicking pages in the site. The endpoint also has some defenses against introspection.",
            "creds": "carlos",
            "cta": "delete carlos",
        }, [("title", "reveal"), ("blurb", "reveal"), ("creds", "wipe"), ("cta", "snap")]),
        el("probe", "EndpointProbe", {
            "title": "hidden endpoint",
            "paths": [
                {"path": "GET /api", "code": "400", "note": "Query not present"},
                {"path": "/api?query=query{__typename}", "code": "200", "note": "data __typename query", "hit": True},
            ],
        }, [("path.0", "reveal"), ("path.1", "stamp")]),
        el("regex", "CodePanel", {
            "title": "introspection block",
            "language": "regex",
            "lines": ["introspection blocked", "regex: \"__schema{\"", "the endpoint also has some defenses against introspection"],
            "footer": "regex: \"__schema{\"",
        }, [("line.0", "reveal"), ("line.1", "reveal"), ("footer", "reveal")]),
        el("payload", "PayloadEditor", {
            "title": "introspection bypass rows",
            "variants": [
                {"text": "__schema\\n{", "note": "newline", "flag": True},
                {"text": "__schema ,{", "note": "comma"},
                {"text": "__schema {", "note": "space"},
            ],
        }, [("variant.0", "reveal"), ("variant.1", "reveal"), ("variant.2", "stamp")]),
        el("resp", "ResponsePanel", {
            "title": "deleteOrganizationUser",
            "status": "200",
            "headers": ["200"],
            "lines": ["mutation { deleteOrganizationUser(input:{id: 3}) { user { id } } }",
                      "{\"data\":{\"deleteOrganizationUser\":{\"user\":{\"id\":3}}}}"],
        }, [("status", "stamp"), ("header.0", "reveal"), ("line.0", "type"), ("line.1", "reveal")]),
        el("hist", "HttpHistory", {
            "caption": "proxy · HTTP history",
            "rows": [
                {"method": "GET", "path": "/api", "status": "400", "note": "Query not present"},
                {"method": "GET", "path": "/api?query=query{__typename}", "status": "200", "note": "confirmed"},
                {"method": "POST", "path": "/graphql", "status": "200", "note": "deleteOrganizationUser"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("stamp", "StampCard", {
            "stamp": "carlos deleted",
            "sub": "deleteOrganizationUser id 3",
            "color": "mint",
        }, [("stamp", "stamp"), ("card", "reveal")]),
    ],
    "flow": [("lab", 4), ("probe", 3), ("regex", 3), ("payload", 4), ("resp", 4), ("hist", 3), ("stamp", 2)],
    "plan_sources": [LAB_ENDPOINT, TOPIC],
}

# ============================================================================ 07
B07 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b07",
    "name": "Lab one: a field the interface never used",
    "context": "POST /graphql/v1 · id 3 missing · postPassword · BlogPost",
    "elements": [
        el("lab", "LabCard", {
            "title": "Lab: Accessing private GraphQL posts",
            "difficulty": "GRAPHQL",
            "blurb": "The blog page for this lab contains a hidden blog post that has a secret password. To solve the lab, find the hidden blog post and enter the password.",
            "creds": "wiener:peter",
            "cta": "find the password",
        }, [("title", "reveal"), ("blurb", "reveal"), ("creds", "wipe"), ("cta", "snap")]),
        el("posts", "StatusTable", {
            "caption": "the blog query returns ids",
            "rows": [
                {"method": "POST", "path": "/graphql/v1", "status": "200", "note": "{\"posts\":[{\"id\":1},{\"id\":2},{\"id\":4}]}"},
                {"method": "POST", "path": "/graphql/v1", "status": "200", "note": "id 3 missing"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp")]),
        el("schema", "SchemaTree", {
            "title": "introspection type",
            "types": [
                {"name": "BlogPost", "fields": [
                    {"name": "id", "type": "Int!"},
                    {"name": "title", "type": "String"},
                    {"name": "postPassword", "type": "String", "flag": True},
                ]},
            ],
        }, [("type.0", "reveal"), ("field.0", "reveal"), ("field.1", "reveal"), ("field.2", "stamp")]),
        el("req", "RequestEditor", {
            "title": "POST /graphql/v1",
            "method": "POST",
            "path": "/graphql/v1",
            "lines": ["Variables: {\"id\": 3}", "+ postPassword"],
            "edit": {"at": 0, "label": "add postPassword"},
        }, [("line.0", "type"), ("line.1", "type"), ("edit", "stamp")]),
        el("resp", "QueryConsole", {
            "title": "post id 3",
            "request": ["query", "Variables: {\"id\": 3}"],
            "response": ["{\"postPassword\":\"***\"}"],
            "status": "200",
        }, [("req.0", "type"), ("req.1", "reveal"), ("resp.0", "stamp")]),
        el("peel", "PeelCard", {
            "title": "the schema advertised a field",
            "surface": "type BlogPost { id: Int! title: String postPassword: String }",
            "underLabel": "String",
            "under": "postPassword",
        }, [("surface", "reveal"), ("under", "peel")]),
        el("note", "AnnotationLayer", {
            "title": "id 3 highlighted as missing",
            "anchor": "postPassword",
            "notes": [
                {"key": "BlogPost", "text": "introspection type", "flag": True},
                {"key": "id 3", "text": "POST /graphql/v1"},
            ],
        }, [("anchor", "reveal"), ("note.0", "pulse"), ("note.1", "reveal")]),
    ],
    "flow": [("lab", 4), ("posts", 3), ("schema", 4), ("req", 3), ("resp", 3), ("peel", 2), ("note", 2)],
    "plan_sources": [LAB_PRIVATE, TOPIC],
}

# ============================================================================ 08
B08 = {
    "part": 2, "zone": "QUIZ CARD", "layout": "b08",
    "name": "Quiz 1: What suggestions leak",
    "context": "QUIZ · introspection disabled · Did you mean",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ 1 · SUGGESTIONS",
            "question": "Introspection is disabled, but the server still answers unknown fields with \"Did you mean ...?\" suggestions. What can an attacker recover?",
            "options": [
                "1) Nothing, because suggestions are cosmetic",
                "2) Field and type names, which rebuild most of the schema",
                "3) The database password",
            ],
            "timer": 6,
            "answer": "2",
        }, [("question", "reveal"), ("option.0", "reveal"), ("option.1", "reveal"), ("option.2", "reveal"),
            ("timer", "count"), ("answer", "stamp")]),
        el("err", "ErrorTrace", {
            "title": "Apollo error",
            "error": "Cannot query field \"passwrod\" on type \"User\". Did you mean \"password\"?",
            "chips": ["password"],
        }, [("error", "type"), ("chip.0", "pulse")]),
        el("err2", "ErrorTrace", {
            "title": "the suggestion list expands",
            "error": "Did you mean \"passwordHash\", \"passwordUpdatedAt\", or \"password\"?",
            "chips": ["passwordHash", "passwordUpdatedAt", "password"],
        }, [("error", "type"), ("chip.0", "reveal"), ("chip.1", "reveal"), ("chip.2", "stamp")]),
        el("verdict", "VerdictCard", {
            "verdict": "Option 2",
            "reason": "field and type names, which rebuild most of the schema",
            "ok": True,
            "detail": "Clairvoyance",
        }, [("verdict", "stamp"), ("reason", "reveal"), ("detail", "reveal")]),
        el("src", "SourceRail", {
            "title": "suggestions are a schema oracle",
            "sources": [
                {"name": "Clairvoyance", "date": "PortSwigger", "tag": "suggestions"},
                {"name": "Apollo", "date": "GraphQL platform", "tag": "Did you mean"},
            ],
        }, [("src.0", "reveal"), ("src.1", "stamp")]),
        el("rule", "RuleBanner", {
            "tag": "fix",
            "text": "Disable suggestions, or errors will rebuild the schema for you",
            "source": "hideSchemaDetailsFromClientErrors",
        }, [("text", "type"), ("source", "reveal")]),
    ],
    "flow": [("quiz", 8), ("err", 2), ("err2", 2), ("verdict", 2), ("src", 2), ("rule", 2)],
    "plan_sources": [TOPIC],
}

# ============================================================================ 09
B09 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b09",
    "name": "Introspection as a self-describing schema",
    "context": "{ __schema { queryType { name } } } · IntrospectionQuery",
    "elements": [
        el("probe", "QueryConsole", {
            "title": "introspection probe",
            "request": ["{\"query\":\"{__schema{queryType{name}}}\"}"],
            "response": ["{\"data\":{\"__schema\":{\"queryType\":{\"name\":\"Query\"}}}}"],
            "status": "200",
        }, [("req.0", "type"), ("resp.0", "reveal"), ("status", "stamp")]),
        el("full", "CodePanel", {
            "title": "full introspection query",
            "language": "graphql",
            "lines": [
                "query IntrospectionQuery {",
                "  __schema { queryType { name } mutationType { name }",
                "    types { ...FullType } directives { name } } }",
                "mutationType { name } types { ...FullType }",
            ],
            "footer": "types, fields, arguments, and deprecations",
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type"), ("line.3", "type")]),
        el("tree", "SchemaTree", {
            "title": "Burp site map",
            "types": [
                {"name": "Query", "fields": [{"name": "product", "type": "Product"}, {"name": "blogPost", "type": "BlogPost"}]},
                {"name": "Mutation", "fields": [{"name": "login", "type": "Session"}]},
                {"name": "BlogPost", "fields": [{"name": "id", "type": "Int!"}, {"name": "title", "type": "String"}]},
                {"name": "User", "fields": [{"name": "password", "type": "String", "flag": True}, {"name": "token", "type": "String", "flag": True}]},
            ],
        }, [("type.0", "reveal"), ("field.0", "reveal"), ("field.1", "reveal"), ("type.1", "reveal"),
            ("field.2", "reveal"), ("field.3", "stamp")]),
        el("menu", "TerminalPanel", {
            "title": "Burp menu",
            "command": "GraphQL > Set introspection query",
            "output": ["site map tree Query, Mutation, BlogPost, User, User.password, User.token"],
        }, [("cmd", "type"), ("line.0", "type")]),
        el("note", "HeaderInspector", {
            "title": "site map tree",
            "pairs": [
                {"k": "Query", "v": "queryType { name }"},
                {"k": "Mutation", "v": "mutationType { name }"},
                {"k": "User.password", "v": "User.token"},
            ],
        }, [("pair.0", "reveal"), ("pair.1", "reveal"), ("pair.2", "stamp")]),
        el("anno", "AnnotationLayer", {
            "title": "the full query",
            "anchor": "__schema",
            "notes": [
                {"key": "User.password", "text": "field", "flag": True},
                {"key": "User.token", "text": "field"},
            ],
        }, [("anchor", "reveal"), ("note.0", "reveal"), ("note.1", "stamp")]),
    ],
    "flow": [("probe", 3), ("full", 5), ("tree", 6), ("menu", 2), ("note", 2), ("anno", 3)],
    "plan_sources": [TOPIC, H1_291531],
}

# ============================================================================ 10
B10 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b10",
    "name": "Lab two: credentials in a resolver nobody guarded",
    "context": "login mutation · getUser · id 0 · id 1 · administrator",
    "elements": [
        el("lab", "LabCard", {
            "title": "Lab: Accidental exposure of private GraphQL fields",
            "difficulty": "GRAPHQL",
            "blurb": "The user management functions for this lab are powered by a GraphQL endpoint. The lab contains an access control vulnerability whereby you can induce the API to reveal user credential fields.",
            "creds": "wiener:peter",
            "cta": "delete carlos",
        }, [("title", "reveal"), ("blurb", "reveal"), ("creds", "wipe"), ("cta", "snap")]),
        el("login", "RequestEditor", {
            "title": "login mutation",
            "method": "POST",
            "path": "/graphql",
            "lines": ["mutation { login(input:{username:\"wiener\", password:\"peter\"}) { token } }"],
        }, [("line.0", "type"), ("title", "reveal")]),
        el("map", "HttpHistory", {
            "caption": "site map · saved queries",
            "rows": [
                {"method": "POST", "path": "/graphql", "status": "200", "note": "login"},
                {"method": "POST", "path": "/graphql", "status": "200", "note": "getUser"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
        el("resp", "StatusTable", {
            "caption": "getUser takes a direct id",
            "rows": [
                {"method": "getUser", "path": "id: 0", "status": "null", "note": "doesn't return a user"},
                {"method": "getUser", "path": "id: 1", "status": "200", "note": "administrator credentials"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp")]),
        el("page", "BrowserPage", {
            "url": "/admin",
            "title": "Users",
            "lines": ["administrator", "delete carlos", "carlos deleted"],
            "status": "200",
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "reveal"), ("line.1", "reveal"), ("line.2", "stamp")]),
        el("sess", "SessionTable", {
            "title": "administrator session",
            "rows": [{"sid": "session", "user": "administrator credentials"}],
        }, [("row.0", "reveal")]),
        el("stamp", "StampCard", {
            "stamp": "carlos deleted",
            "sub": "no field level authorization",
            "color": "coral",
        }, [("stamp", "stamp"), ("card", "reveal")]),
    ],
    "flow": [("lab", 4), ("login", 2), ("map", 2), ("resp", 3), ("page", 4), ("sess", 2), ("stamp", 2)],
    "plan_sources": [LAB_FIELDS, TOPIC],
}

# ============================================================================ 11
B11 = {
    "part": 3, "zone": "LOWER THIRD", "layout": "b11",
    "name": "Suggestions are a schema oracle",
    "context": "Did you mean \"password\"? · Clairvoyance · hideSchemaDetailsFromClientErrors",
    "elements": [
        el("err1", "ErrorTrace", {
            "title": "Apollo error box",
            "error": "Cannot query field \"passwrod\" on type \"User\". Did you mean \"password\"?",
            "chips": ["password"],
        }, [("error", "type"), ("chip.0", "pulse")]),
        el("err2", "ErrorTrace", {
            "title": "the suggestion list expands",
            "error": "Did you mean \"passwordHash\", \"passwordUpdatedAt\", or \"password\"?",
            "chips": ["passwordHash", "passwordUpdatedAt", "password"],
        }, [("error", "type"), ("chip.0", "reveal"), ("chip.1", "reveal"), ("chip.2", "stamp")]),
        el("tree", "SchemaTree", {
            "title": "Clairvoyance recovered fields",
            "types": [
                {"name": "User", "fields": [
                    {"name": "mfaEnabled", "type": "Boolean"},
                    {"name": "email", "type": "String"},
                    {"name": "role", "type": "String"},
                ]},
            ],
        }, [("type.0", "reveal"), ("field.0", "reveal"), ("field.1", "reveal"), ("field.2", "stamp")]),
        el("src", "SourceRail", {
            "title": "the tool",
            "sources": [
                {"name": "Clairvoyance", "date": "suggestions", "tag": "recover the schema"},
            ],
        }, [("src.0", "reveal")]),
        el("code", "CodePanel", {
            "title": "disable the leak",
            "language": "js",
            "lines": ["hideSchemaDetailsFromClientErrors", "Apollo Server v4 and above", "Disable suggestions"],
        }, [("line.0", "type"), ("line.1", "reveal"), ("line.2", "stamp")]),
        el("rule", "RuleBanner", {
            "tag": "lower third",
            "text": "Disable suggestions, or errors will rebuild the schema for you",
            "source": "Apollo Server v4",
        }, [("text", "type"), ("source", "reveal")]),
    ],
    "flow": [("err1", 3), ("err2", 4), ("tree", 3), ("src", 2), ("code", 3), ("rule", 2)],
    "plan_sources": [TOPIC],
}

# ============================================================================ 12
B12 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b12",
    "name": "Lab four: the rate limiter counts requests",
    "context": "POST /graphql · 100 aliases · 429 · one 200",
    "elements": [
        el("lab", "LabCard", {
            "title": "Lab: Bypassing GraphQL brute force protections",
            "difficulty": "GRAPHQL",
            "blurb": "The API endpoint has a rate limiter that returns an error if it receives too many requests from the same origin in a short space of time.",
            "creds": "carlos",
            "cta": "one request",
        }, [("title", "reveal"), ("blurb", "reveal"), ("creds", "wipe"), ("cta", "snap")]),
        el("status", "StatusTable", {
            "caption": "three single logins",
            "rows": [
                {"method": "POST", "path": "/graphql", "status": "429", "note": "Retry after 60"},
                {"method": "POST", "path": "/graphql", "status": "429", "note": "rate limit error"},
            ],
        }, [("row.0", "stamp"), ("row.1", "pulse")]),
        el("alias", "AliasBatch", {
            "title": "one mutation, alias rows bruteforce0 ... bruteforce99",
            "header": "POST /graphql",
            "aliasPrefix": "bruteforce",
            "body": "login(input:{password:\"$password\", username:\"carlos\"}) { token success }",
            "passwords": ["123456", "password", "12345678", "qwerty", "letmein"],
            "total": 100,
            "footer": "login(input:{password:\"...\", username:\"carlos\"}) { token success }",
        }, [("alias.0", "reveal"), ("alias.1", "reveal"), ("alias.2", "pulse"), ("alias.3", "reveal"), ("alias.4", "stamp")]),
        el("resp", "QueryConsole", {
            "title": "response holds one hundred results",
            "request": ["mutation {", "  bruteforce0: login(...)", "}"],
            "response": [
                "\"success\": false",
                "\"success\": true, \"token\": \"***\"",
            ],
            "status": "200",
        }, [("req.0", "type"), ("resp.0", "reveal"), ("resp.1", "stamp")]),
        el("count", "CounterBoard", {
            "title": "the limiter sees one request",
            "stats": [
                {"label": "requests", "from": 100, "to": 1},
                {"label": "operations", "from": 1, "to": 100},
                {"label": "results", "from": 0, "to": 100},
            ],
        }, [("count.0", "count"), ("count.1", "count"), ("count.2", "stamp")]),
        el("gate", "GateSimulator", {
            "title": "requests counted, operations ignored",
            "gate": "rate limiter",
            "lanes": [
                {"name": "single logins", "detail": "one request each", "verdict": "DENY"},
                {"name": "one aliased mutation", "detail": "hundred operations", "verdict": "ALLOW"},
            ],
        }, [("lane.0", "reveal"), ("lane.1", "reveal"), ("gate", "stamp")]),
        el("stamp", "StampCard", {
            "stamp": "one 200",
            "sub": "one true, token highlighted",
            "color": "mint",
        }, [("stamp", "stamp"), ("card", "reveal")]),
    ],
    "flow": [("lab", 4), ("status", 3), ("alias", 6), ("resp", 3), ("count", 3), ("gate", 3), ("stamp", 2)],
    "plan_sources": [LAB_BRUTE, TOPIC],
}

# ============================================================================ 13
B13 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b13",
    "name": "Array batching and the one-time password",
    "context": "JSON array of operations · one POST · 000000 to 999999",
    "elements": [
        el("console", "QueryConsole", {
            "title": "JSON array of operations",
            "request": [
                "POST /graphql",
                "[{\"query\":\"mutation{login(...)}\"},",
                " {\"query\":\"mutation{login(...)}\"},",
                " {\"query\":\"mutation{login(...)}\"}]",
            ],
            "response": ["three result objects", "200"],
            "status": "200",
        }, [("req.0", "type"), ("req.1", "type"), ("req.3", "reveal"), ("resp.0", "stamp")]),
        el("payload", "PayloadEditor", {
            "title": "array body",
            "variants": [
                {"text": "[{\"query\":\"mutation{login(...)}\"}]", "note": "array of operations"},
                {"text": "{\"query\":\"mutation{login(...)}\"}", "note": "single operation"},
                {"text": "[{...},{...},{...}]", "note": "one POST", "flag": True},
            ],
        }, [("variant.0", "reveal"), ("variant.1", "reveal"), ("variant.2", "stamp")]),
        el("otp", "CounterBoard", {
            "title": "one time password",
            "stats": [
                {"label": "digits", "from": 0, "to": 6},
                {"label": "guesses", "from": 0, "to": 1000000},
                {"label": "HTTP requests", "from": 1000, "to": 1},
            ],
        }, [("count.0", "count"), ("count.1", "count"), ("count.2", "stamp")]),
        el("meter", "ImpactMeter", {
            "title": "one request, every guess",
            "bars": [
                {"label": "000000", "value": 0.1, "display": "guess", "note": "first"},
                {"label": "999999", "value": 0.9, "display": "guess", "note": "last"},
                {"label": "one request", "value": 1, "display": "1 POST", "note": "every code"},
            ],
        }, [("bar.0", "reveal"), ("bar.1", "count"), ("bar.2", "stamp")]),
        el("src", "SourceRail", {
            "title": "documented batching bypass",
            "sources": [
                {"name": "Checkmarx", "date": "21 December 2022", "tag": "batching attack"},
                {"name": "Imperva", "date": "5 September 2023", "tag": "seen in the wild"},
                {"name": "OWASP", "date": "GraphQL Cheat Sheet", "tag": "DoS"},
            ],
        }, [("src.0", "reveal"), ("src.1", "reveal"), ("src.2", "stamp")]),
        el("proxy", "ProxyTimeline", {
            "caption": "one POST in the proxy",
            "events": [
                {"t": "1", "method": "POST", "path": "/graphql", "status": "200", "flag": "array of operations"},
                {"t": "2", "method": "POST", "path": "/graphql", "status": "200", "flag": "many OTP guesses"},
            ],
        }, [("event.0", "reveal"), ("event.1", "stamp")]),
        el("rule", "RuleBanner", {
            "tag": "lower third",
            "text": "1 HTTP request, many OTP guesses",
            "source": "Imperva",
        }, [("text", "type"), ("source", "reveal")]),
    ],
    "flow": [("console", 4), ("payload", 3), ("otp", 3), ("meter", 3), ("src", 3), ("proxy", 2), ("rule", 2)],
    "plan_sources": [BATCH, TOPIC],
}

# ============================================================================ 14
B14 = {
    "part": 4, "zone": "QUIZ CARD", "layout": "b14",
    "name": "Quiz 2: What actually blocks GraphQL CSRF",
    "context": "QUIZ · application/json · CORS preflight",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ 2 · CSRF",
            "question": "An endpoint accepts only POST with Content-Type: application/json, validates that header, and rejects form bodies. Which statement is true?",
            "options": [
                "1) A cross-site HTML form can still forge the mutation",
                "2) A browser cannot send that content type cross-origin without a CORS preflight, so the CSRF path is closed",
                "3) Renaming the mutation to a random string closes it",
            ],
            "timer": 6,
            "answer": "2",
        }, [("question", "reveal"), ("option.0", "reveal"), ("option.1", "reveal"), ("option.2", "reveal"),
            ("timer", "count"), ("answer", "stamp")]),
        el("csrf", "CsrfFrame", {
            "title": "who can send the request",
            "target": "cross-site HTML form",
            "iframe": "x-www-form-urlencoded",
            "state": "no preflight",
            "result": "forged mutation",
        }, [("target", "reveal"), ("iframe", "reveal"), ("state", "reveal"), ("result", "stamp")]),
        el("hdr", "HeaderInspector", {
            "title": "content type validated",
            "pairs": [
                {"k": "Content-Type", "v": "application/json"},
                {"k": "preflight", "v": "CORS preflight"},
                {"k": "form bodies", "v": "rejects form bodies"},
            ],
        }, [("pair.0", "reveal"), ("pair.1", "reveal"), ("pair.2", "stamp")]),
        el("status", "StatusTable", {
            "caption": "content type decides",
            "rows": [
                {"method": "POST", "path": "/graphql", "status": "200", "note": "Content-Type: application/json"},
                {"method": "POST", "path": "/graphql", "status": "200", "note": "x-www-form-urlencoded"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp")]),
        el("verdict", "VerdictCard", {
            "verdict": "Option 2",
            "reason": "a browser cannot send that content type cross-origin without a CORS preflight",
            "ok": True,
            "detail": "the CSRF path is closed",
        }, [("verdict", "stamp"), ("reason", "reveal"), ("detail", "reveal")]),
        el("rule", "RuleBanner", {
            "tag": "fix",
            "text": "JSON POST only, content type validated",
            "source": "PortSwigger",
        }, [("text", "type"), ("source", "reveal")]),
    ],
    "flow": [("quiz", 8), ("csrf", 3), ("hdr", 2), ("status", 2), ("verdict", 2), ("rule", 2)],
    "plan_sources": [TOPIC],
}

# ============================================================================ 15
B15 = {
    "part": 5, "zone": "L/R SPLIT", "layout": "b15",
    "name": "Lab five: form encoding reopens CSRF",
    "context": "x-www-form-urlencoded · changeEmail · auto submit",
    "elements": [
        el("lab", "LabCard", {
            "title": "Lab: Performing CSRF exploits over GraphQL",
            "difficulty": "GRAPHQL",
            "blurb": "The endpoint accepts requests with a content-type of x-www-form-urlencoded and is therefore vulnerable to cross-site request forgery (CSRF) attacks.",
            "creds": "wiener:peter",
            "cta": "victim email changed",
        }, [("title", "reveal"), ("blurb", "reveal"), ("creds", "wipe"), ("cta", "snap")]),
        el("body", "RequestEditor", {
            "title": "form-encoded mutation",
            "method": "POST",
            "path": "/graphql",
            "lines": [
                "query=mutation+changeEmail($input:+ChangeEmailInput!)+{...}",
                "&operationName=changeEmail",
                "&variables={\"input\":{\"email\":\"hacker@hacker.com\"}}",
            ],
            "edit": {"at": 1, "label": "operationName changeEmail"},
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "reveal"), ("edit", "stamp")]),
        el("html", "CodePanel", {
            "title": "generated HTML",
            "language": "html",
            "lines": [
                "<form action=\"https://LAB-ID.web-security-academy.net/graphql\" method=\"POST\">",
                "<input type=\"hidden\" name=\"query\" value=\"mutation changeEmail($input: ChangeEmailInput!) {...}\">",
                "<input type=\"hidden\" name=\"variables\" value='{\"input\":{\"email\":\"attacker@evil.net\"}}'>",
                "<script>document.forms[0].submit()</script>",
            ],
            "boxed": "changeEmail",
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type"), ("line.3", "type")]),
        el("csrf", "CsrfFrame", {
            "title": "document.forms[0].submit()",
            "target": "https://LAB-ID.web-security-academy.net/graphql",
            "iframe": "document.forms[0].submit()",
            "state": "victim cookie rides along",
            "result": "email changed",
        }, [("target", "reveal"), ("iframe", "reveal"), ("state", "reveal"), ("result", "stamp")]),
        el("page", "BrowserPage", {
            "url": "/graphql",
            "title": "My Account",
            "lines": ["victim email changed", "email changed"],
            "status": "200",
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "stamp"), ("line.1", "reveal")]),
        el("jar", "CookieJar", {
            "title": "session cookie",
            "cookies": [{"name": "session", "value": "***", "flags": "POST"}],
        }, [("cookie.0", "reveal")]),
        el("stamp", "StampCard", {
            "stamp": "email changed",
            "sub": "cross-site form, no preflight",
            "color": "coral",
        }, [("stamp", "stamp"), ("card", "reveal")]),
    ],
    "flow": [("lab", 4), ("body", 4), ("html", 4), ("csrf", 3), ("page", 3), ("jar", 2), ("stamp", 2)],
    "plan_sources": [LAB_CSRF, TOPIC],
}

# ============================================================================ 16
B16 = {
    "part": 5, "zone": "L/R SPLIT", "layout": "b16",
    "name": "Injection behind an argument: HackerOne report 435066",
    "context": "embedded_submission_form_uuid · SET SESSION · pg_sleep(5)",
    "elements": [
        el("term", "TerminalPanel", {
            "title": "timed request",
            "command": "POST /graphql?embedded_submission_form_uuid=1%27%3BSELECT%201%3BSELECT%20pg_sleep(5)%3B--%27",
            "output": ["real 5.726s", "real 10.557s  (pg_sleep 10)"],
        }, [("cmd", "type"), ("line.0", "reveal"), ("line.1", "type")]),
        el("code", "CodePanel", {
            "title": "the vulnerable Ruby",
            "language": "ruby",
            "lines": [
                "new_parameters.each do |key, value|",
                "  safe_query += \"SET SESSION #{key} TO #{value};\"",
                "end",
                "connection.query(safe_query)",
            ],
            "boxed": "#{key} TO #{value}",
        }, [("line.0", "type"), ("line.1", "type"), ("line.3", "reveal"), ("box", "stamp")]),
        el("art", "ArticleCard", {
            "source": "HackerOne",
            "date": "6 November 2018",
            "kicker": "HACKERONE REPORT · 435066",
            "headline": "SQL injection in GraphQL endpoint through embedded_submission_form_uuid parameter",
            "lines": [
                "Input fields are properly sanitized. However, GraphQL parameters, were not.",
                "The embedded_submission_form_uuid parameter in the /graphql endpoint is vulnerable to a SQL injection.",
            ],
        }, [("masthead", "stamp"), ("date", "wipe"), ("headline", "reveal"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("quote", "ResearchQuote", {
            "kicker": "impact",
            "quote": "The SQL injections seems to be executing in the context of the secure schema, so impact is currently unknown.",
            "attribution": "jobert",
        }, [("quote", "reveal"), ("attribution", "reveal")]),
        el("diff", "DiffPanel", {
            "title": "why impact was bounded",
            "left": {"label": "public schema", "lines": ["where all the data resides"]},
            "right": {"label": "secure schema", "lines": ["derived views from the public schema", "data based on the currently signed in user"]},
        }, [("l.0", "reveal"), ("r.0", "reveal"), ("r.1", "reveal")]),
        el("stamp", "StampCard", {
            "stamp": "not exploited",
            "sub": "A hot fix for the security vulnerability was released",
            "color": "mint",
        }, [("stamp", "stamp"), ("card", "reveal")]),
    ],
    "flow": [("term", 3), ("code", 4), ("art", 4), ("quote", 2), ("diff", 3), ("stamp", 2)],
    "plan_sources": [H1_435066, TOPIC],
}

# ============================================================================ 17
B17 = {
    "part": 5, "zone": "LOWER THIRD", "layout": "b17",
    "name": "Why this track stops short of SQL injection",
    "context": "ALLOWED_KEYS · exec_params · no SQL injection lab in this track",
    "elements": [
        el("rule", "RuleBanner", {
            "tag": "lower third",
            "text": "Every resolver argument is an injection point until it is bound",
            "source": "the fix",
        }, [("text", "type"), ("source", "reveal")]),
        el("code", "CodePanel", {
            "title": "key allowlisted, value bound",
            "language": "ruby",
            "lines": [
                "ALLOWED_KEYS = %w[statement_timeout lock_timeout]",
                "raise unless ALLOWED_KEYS.include?(key)",
                "connection.exec_params(\"SET SESSION #{key} TO $1\", [value])",
            ],
            "footer": "key allowlisted, value bound",
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type"), ("footer", "reveal")]),
        el("diff", "DiffPanel", {
            "title": "interpolated vs bound",
            "left": {"label": "BEFORE", "lines": ["SET SESSION #{key} TO #{value};", "connection.query(safe_query)"]},
            "right": {"label": "AFTER", "lines": ["ALLOWED_KEYS.include?(key)", "connection.exec_params(\"SET SESSION #{key} TO $1\", [value])"]},
        }, [("l.0", "reveal"), ("l.1", "reveal"), ("r.0", "reveal"), ("r.1", "stamp")]),
        el("term", "TerminalPanel", {
            "title": "bound parameter",
            "command": "connection.exec_params(\"SET SESSION #{key} TO $1\", [value])",
            "output": ["key allowlisted", "value bound"],
        }, [("cmd", "type"), ("line.0", "reveal"), ("line.1", "type")]),
        el("labs", "Checklist", {
            "title": "no SQL injection lab in this track",
            "rows": [
                {"text": "1. private posts"},
                {"text": "2. field exposure"},
                {"text": "3. hidden endpoint"},
                {"text": "4. brute force"},
                {"text": "5. CSRF"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal"), ("row.4", "stamp")]),
        el("ladder", "StepLadder", {
            "title": "no SQL injection lab in this track",
            "steps": [
                {"n": "1", "label": "schema exposure"},
                {"n": "2", "label": "access control"},
                {"n": "3", "label": "batching"},
                {"n": "4", "label": "CSRF", "flag": True},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "stamp")]),
    ],
    "flow": [("rule", 2), ("code", 4), ("diff", 3), ("term", 2), ("labs", 4), ("ladder", 3)],
    "plan_sources": [TOPIC, H1_435066],
}

# ============================================================================ 18
B18 = {
    "part": 5, "zone": "FULL", "layout": "b18",
    "name": "Detection checklist and the fix",
    "context": "{__typename} · introspection · suggestions · 100 aliases",
    "elements": [
        el("rule", "RuleBanner", {
            "tag": "verify",
            "text": "Verification checklist",
            "source": "checklist",
        }, [("text", "type"), ("source", "reveal")]),
        el("check", "Checklist", {
            "title": "Verification checklist",
            "rows": [
                {"text": "1. Fingerprint with {__typename}; note methods and content types"},
                {"text": "2. Run introspection; retry with newline or comma if blocked"},
                {"text": "3. Walk fields through suggestions and error text"},
                {"text": "4. Batch 100 aliases and see whether the limiter counts requests"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "stamp")]),
        el("route", "RouteScene", {
            "passes": [
                {"n": "1", "title": "endpoint", "sub": "universal query"},
                {"n": "2", "title": "schema", "sub": "introspection or suggestions"},
                {"n": "3", "title": "fields", "sub": "error text"},
                {"n": "4", "title": "aliases", "sub": "hundred aliased attempts"},
            ],
            "checkpoints": [{"label": "endpoint"}, {"label": "schema"}, {"label": "fields"}, {"label": "limiter"}],
        }, [("pass.0", "reveal"), ("pass.1", "reveal"), ("pass.2", "reveal"), ("pass.3", "stamp")]),
        el("sign", "SignoffBoard", {
            "title": "Fix",
            "stamp": "fixed",
            "rows": [
                {"n": "1", "text": "Disable introspection and suggestions on private APIs"},
                {"n": "2", "text": "JSON POST only, content type validated"},
                {"n": "3", "text": "CSRF token if forms are accepted"},
                {"n": "4", "text": "Depth, alias, and operation limits"},
                {"n": "5", "text": "Rate limit by operation"},
                {"n": "6", "text": "Authorize every resolver field, parameterize every query"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal"), ("row.4", "reveal"), ("row.5", "stamp"), ("stamp", "stamp")]),
        el("evid", "EvidenceTable", {
            "title": "what proves each finding",
            "rows": [
                {"observed": "discovery", "means": "Fingerprint with {__typename}", "tone": "ok"},
                {"observed": "schema", "means": "Run introspection", "tone": "warn"},
                {"observed": "fields", "means": "Walk fields through suggestions and error text", "tone": "warn"},
                {"observed": "limiter", "means": "Batch 100 aliases", "tone": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "stamp")]),
        el("step", "StepLadder", {
            "title": "configuration and resolvers together",
            "steps": [
                {"n": "1", "label": "content type validated"},
                {"n": "2", "label": "introspection and suggestions off"},
                {"n": "3", "label": "depth and alias caps"},
                {"n": "4", "label": "per operation rate limits"},
                {"n": "5", "label": "authorization plus parameterized queries", "flag": True},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "reveal"), ("step.4", "stamp")]),
    ],
    "flow": [("rule", 2), ("check", 5), ("route", 4), ("sign", 6), ("evid", 3), ("step", 4)],
    "plan_sources": [TOPIC],
}

# ============================================================================ 19
B19 = {
    "part": 6, "zone": "FULL", "layout": "b19",
    "name": "Recap: a menu, a door, and a resolver",
    "context": "one endpoint · a public schema · many operations · arguments reach the database",
    "elements": [
        el("path", "RequestPath", {
            "title": "The GraphQL Request Path",
            "nodes": [
                {"label": "query + variables", "sub": "one endpoint", "tone": "mint"},
                {"label": "single endpoint /graphql", "sub": "fingerprint with __typename", "tone": "amber"},
                {"label": "validate against schema", "sub": "introspection and suggestions", "tone": "amber"},
                {"label": "resolver", "sub": "authorize and parameterize", "tone": "mint"},
                {"label": "database", "sub": "arguments reach it", "tone": "coral"},
            ],
            "sats": [{"label": "__schema", "at": 2, "sub": "the menu"}, {"label": "aliases", "at": 0, "sub": "multiply the order"}],
        }, [("node.0", "reveal"), ("node.1", "pulse"), ("node.2", "reveal"), ("node.3", "reveal"), ("node.4", "stamp")]),
        el("anno", "AnnotationLayer", {
            "title": "four callouts",
            "anchor": "The GraphQL Request Path",
            "notes": [
                {"key": "1. One endpoint", "text": "fingerprint it with {__typename}"},
                {"key": "2. Schema is public", "text": "introspection and suggestions map it"},
                {"key": "3. Many operations", "text": "aliases and batching bypass request limits"},
                {"key": "4. Arguments reach the database", "text": "authorize and parameterize in resolvers", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "reveal"), ("note.1", "reveal"), ("note.2", "reveal"), ("note.3", "stamp")]),
        el("kill", "KillChain", {
            "title": "five labs, one arc",
            "steps": [
                {"label": "hidden endpoint", "sub": "discovery"},
                {"label": "private posts", "sub": "schema exposure"},
                {"label": "field exposure", "sub": "access control"},
                {"label": "brute force", "sub": "aliases", "flag": True},
                {"label": "CSRF", "sub": "form encoding"},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "reveal"), ("step.4", "stamp")]),
        el("check", "Checklist", {
            "title": "what stops these labs",
            "rows": [
                {"text": "1. One endpoint: fingerprint it with {__typename}"},
                {"text": "2. Schema is public: introspection and suggestions map it"},
                {"text": "3. Many operations: aliases and batching bypass request limits"},
                {"text": "4. Arguments reach the database: authorize and parameterize in resolvers"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "stamp")]),
        el("sign", "SignoffBoard", {
            "title": "GraphQL Verification Checklist",
            "stamp": "VERIFIED",
            "rows": [
                {"n": "1", "text": "disable introspection on it"},
                {"n": "2", "text": "Make sure that suggestions are disabled."},
                {"n": "3", "text": "Configure operation limits."},
                {"n": "4", "text": "JSON POST only, content type validated"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal"), ("stamp", "stamp")]),
        el("rule", "RuleBanner", {
            "tag": "recap",
            "text": "Make sure that suggestions are disabled.",
            "source": "PortSwigger",
        }, [("text", "type"), ("source", "reveal")]),
    ],
    "flow": [("path", 5), ("anno", 5), ("kill", 4), ("check", 4), ("sign", 4), ("rule", 2)],
    "plan_sources": [TOPIC, LAB_BRUTE, LAB_PRIVATE, LAB_FIELDS, LAB_ENDPOINT, LAB_CSRF],
}

BLOCKS = [B01, B02, B03, B04, B05, B06, B07, B08, B09, B10,
          B11, B12, B13, B14, B15, B16, B17, B18, B19]

# ------------------------------------------------------------------ beat counts


def beat_counts() -> list[int]:
    """Beats per block: ~2.02 s each, from the real narration durations.

    Reads out/audio-plan.json (build_audio.py output: per-block speech + hold)
    when present; falls back to a word-rate estimate before TTS lands.
    """
    import re
    from pathlib import Path as P

    plan_path = HERE / "out/audio-plan.json"
    if plan_path.exists():
        ap = json.loads(plan_path.read_text())
        out = []
        for b in ap["blocks"]:
            dur = b["D"] - 0.3
            out.append(max(2, round(dur / 2.02)))
        for i, b in enumerate(BLOCKS):
            if any(e["type"] == "QuizCard" for e in b["elements"]):
                out[i] = min(out[i], 11)
        return out

    txt = (HERE / SCRIPT).read_text()
    dlg = re.findall(r'DIALOGUE: "(.*?)"\n', txt, re.S)
    return [max(2, round(len(d.split()) / 2.6 / 2.02)) for d in dlg]


SHOT_CYCLE = ["wide", "push-l", "push-r", "top", "drift", "bottom", "push-l", "wide"]
KIND_TRANS = {"sweep": "sweep", "stamp": "pulse", "snap": "pulse", "wipe": "sweep", "count": "pulse"}


def allocate(block: dict, n: int):
    """Reserve one reveal per element, then feed beats in flow order."""
    els = block["elements"]
    steps = {e["id"]: list(e["steps"]) for e in els}
    order = [eid for eid, _ in block["flow"]]
    for e in els:
        if e["id"] not in order:
            order.append(e["id"])
    if n < len(order):
        raise SystemExit(f"{block['name']}: {n} beats for {len(order)} elements")
    flow = dict(block["flow"])
    counts = {eid: max(1, min(flow.get(eid, len(steps[eid])), len(steps[eid]))) for eid in order}
    total = sum(counts.values())
    while total > n:
        cands = [eid for eid in reversed(order) if counts[eid] > 1]
        if not cands:
            raise SystemExit(f"{block['name']}: cannot trim to {n} beats")
        counts[cands[0]] -= 1
        total -= 1
    guard = 0
    while total < n:
        moved = False
        for eid in order:
            if total < n and counts[eid] < len(steps[eid]):
                counts[eid] += 1
                total += 1
                moved = True
        guard += 1
        if not moved or guard > 500:
            raise SystemExit(f"{block['name']}: not enough steps for {n} beats (have {total})")
    seq = []
    for eid in order:
        for st in steps[eid][: counts[eid]]:
            seq.append((eid, st[0], st[1]))
    assert len(seq) == n, (block["name"], len(seq), n)
    return seq


def build_beats(block: dict, n: int) -> list[dict]:
    seq = allocate(block, n)
    all_ids = [e["id"] for e in block["elements"]]
    beats = []
    prev_el = None
    for i, (eid, reveal, kind) in enumerate(seq):
        shot = SHOT_CYCLE[i % len(SHOT_CYCLE)]
        visible = None
        if shot == "macro":
            j = all_ids.index(eid)
            nb = all_ids[(j + 1) % len(all_ids)]
            visible = [eid] if nb == eid else [eid, nb]
        trans = KIND_TRANS.get(kind, "glide")
        if prev_el is not None and eid != prev_el and trans != "sweep":
            trans = "push"
        prev_el = eid
        beats.append({
            "el": eid, "reveal": reveal, "focus": reveal,
            "kind": kind, "shot": shot, "trans": trans,
            **({"visible": visible} if visible else {}),
        })
    return beats


def main():
    counts = beat_counts()
    plan_blocks = []
    for i, (b, n) in enumerate(zip(BLOCKS, counts)):
        frames = LAYOUTS[b["layout"]]
        if len(frames) != len(b["elements"]):
            raise SystemExit(f"{b['name']}: {len(b['elements'])} elements vs {len(frames)} frames")
        elements = []
        for e, f in zip(b["elements"], frames):
            elements.append({"id": e["id"], "type": e["type"], "frame": f, "data": e["data"]})
        beats = build_beats(b, n)
        seen = set()
        dup = 0
        for bt in beats:
            key = (bt["el"], bt["reveal"])
            if key in seen:
                dup += 1
            seen.add(key)
        if dup:
            raise SystemExit(f"{b['name']}: {dup} duplicate reveals")
        plan_blocks.append({
            "part": b["part"], "zone": b["zone"], "name": b["name"], "layout": b["layout"],
            "context": b.get("context", ""),
            "elements": elements, "beats": beats,
            **({"plan_sources": b["plan_sources"]} if b.get("plan_sources") else {}),
        })

    plan = {
        "script": SCRIPT,
        "captions": "captions.srt",
        "series": "GRAPHQL EXPLAINED",
        "version": 4,
        "standard": (
            "SCALE: one scene file per beat; 6-10 specialised components staged per block; "
            "every beat reveals NEW material. Stage strings come only from the VISUAL line or "
            "recorded plan_sources."
        ),
        "blocks": plan_blocks,
    }
    out = HERE / "stage-plan-graphql.json"
    out.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    total_beats = sum(len(b["beats"]) for b in plan_blocks)
    print(f"wrote {out}")
    print(f"blocks={len(plan_blocks)} elements={sum(len(b['elements']) for b in plan_blocks)} beats={total_beats}")
    for i, b in enumerate(plan_blocks, 1):
        types = {e["type"] for e in b["elements"]}
        print(f"  {i:02d} el={len(b['elements'])} beats={len(b['beats']):2d} types={len(types):2d}  {b['name'][:54]}")


if __name__ == "__main__":
    main()
