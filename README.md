<h2 align="center">CXBOX Demo</h2>
<div align="center">
<a href="https://github.com/CX-Box/cxbox-demo/actions/workflows/build_main.yml"><img src="https://github.com/CX-Box/cxbox-demo/actions/workflows/build_main.yml/badge.svg" title="">
</a>
<a href="https://sonarcloud.io/summary/overall?id=CX-Box_cxbox-demo"><img src="https://sonarcloud.io/api/project_badges/measure?project=CX-Box_cxbox-demo&metric=alert_status&branch=main" alt="sonar" title="">
</a>
</div>


<blockquote>
<div> 
<p align="center">
<h4 align="center">CXBOX - Rapid Enterprise Level Application Development Platform</h4>

<p align="center">
<a href="http://www.apache.org/licenses/LICENSE-2.0"><img src="https://img.shields.io/badge/license-Apache%20License%202.0-blue.svg?style=flat" alt="license" title=""></a>
</p>

<div align="center">
  <h3>
    <a href="http://cxbox.org/" target="_blank">
      Website
    </a>
    <span> | </span>
    <a href="https://demo.cxbox.org/" target="_blank">
      Demo
    </a>
    <span> | </span>
    <a href="http://doc.cxbox.org/" target="_blank">
      Documentation
    </a>
  </h3>

</div>



<h3>Description</h2>
<p>
CXBOX main purpose is to speed up development of typical Enterprise Level Application based on Spring Boot. A fixed
contract with a user interface called <a href="https://github.com/CX-Box/cxbox-ui" target="_blank">Cxbox-UI</a> allows backend developer to create
typical interfaces providing just Json meta files. Full set of typical Enterprise Level UI components included -
widgets, fields, layouts (views), navigation (screens).
</p>
</div>

<h3>Using CXBOX</h2>
<ul>
<li> <a href="https://plugins.jetbrains.com/plugin/19523-tesler-helper" target="_blank">download Intellij Plugin</a> adds platform specific autocomplete, inspection, navigation and code generation features.
</li>
<li>
 <a href="https://github.com/CX-Box/cxbox-demo" target="_blank">download Demo</a> and follow <a href="https://github.com/CX-Box/cxbox-demo#readme" target="_blank">README.md</a> instructions. Feel free to use demo as template project to start your own projects
</li>
</ul>
</blockquote>

# CXBOX Demo
## Prerequisites:

#####

* java 17
* maven 3.6+
* node.js 18+
* yarn installed globally (npm install -g yarn / sudo npm install -g yarn)
* git
* docker
* docker-compose

## Getting started with Postgres

* [download Demo](https://github.com/CX-Box/cxbox-demo) source code


* install dependencies and build back-end and front-end

```
mvn clean install -PUI -U
```

* start environment

```bash
docker-compose up -d
```

* run application

```
press green button in Application.java
```

## Usage

* Feel free to use this demo project as template to start your own projects!

### Client name suggestions with CXBOX-1456 v2

The **Client Name** suggestion field on the client edit page sends the typed `query` to the `clientSuggestion` business component. Build and install the CXBOX-1456 v2 core snapshot (`5.0.5-CXBOX-1456-v2-SNAPSHOT`) before building this demo with Maven.

- `SEARCH_FUZZY_ENABLED=true` enables normalized substring matching on PostgreSQL and Oracle. Every token must match. Case, `ё`/`е`, punctuation between tokens and token order can vary.
- `SEARCH_FUZZY_TYPO_ENABLED=true` adds the PostgreSQL fallback when the first stage finds zero rows by default. PostgreSQL requires `pg_trgm` and `fuzzystrmatch`. Set `LIQUIBASE_CONTEXTS=local,fuzzy-search-typos` to let Liquibase install `fuzzystrmatch` on a local demo database. On a managed database, the extensions can be provisioned before enabling the fallback.
- `SEARCH_FUZZY_TYPO_THRESHOLD` sets the trigram threshold (default `0.35`). `SEARCH_FUZZY_TYPO_FALLBACK_BELOW` sets the minimum number of exact rows needed to skip the typo stage (default `1`). The fallback allows one edit for 3–5 letter tokens and two edits for tokens with 6 or more letters by default. Short tokens and tokens containing digits use substring matching. Results in the fallback are ordered by edit distance.

With a row named `Фёдоров Пётр Сергеевич` and the default settings:

| Input | Result |
| --- | --- |
| `ПЁТР, федоров` | Matches in the first stage on both databases |
| `федров`, `федоррв`, `федороов`, `фдеоров` | Matches in the PostgreSQL fallback (missing, wrong, extra and swapped letters) |
| `федров серг` | Matches in the PostgreSQL fallback, with `серг` as an exact prefix |
| `федрв`, `федоровпетр`, `пр`, `atljhjd`, `fedorov` | No match for this row |

For `Иван Петров`, `ивн` matches in the PostgreSQL fallback. `ивна` takes two edits, so it exceeds the one-edit limit for four-letter tokens. `кит` and `кот` have an edit distance of one and a trigram similarity of `0.25`, which falls below the default threshold. For `ООО Альфа 24`, `24` matches and `25` does not. The Oracle example uses the first stage.

### Dictionary search in the client edit form

The `dictionary` and `multipleSelect` dropdowns search the values supplied in row metadata locally. The login response supplies `cxbox.search.fuzzy` through `featureSettings`. Enable `SEARCH_FUZZY_ENABLED` for normalized matching and `SEARCH_FUZZY_TYPO_ENABLED` for typo fallback after installing the PostgreSQL extensions.

The dropdowns apply the shared fallback, token and edit-distance limits. Each approximate token must pass the browser's approximation of the PostgreSQL trigram check and Fuse.js. The dedicated `SEARCH_FUZZY_DICTIONARY_FUSE_THRESHOLD` setting defaults to `0.35`. Lower values are stricter in Fuse.js. In the shared trigram check, higher `SEARCH_FUZZY_TYPO_THRESHOLD` values are stricter. Sign in again to pick up updated settings.

The `clientSuggestion` BC searches `fullName` and `address` across all its widgets. Column filters retain their existing behavior. Selecting a result stores the original dictionary value.

In **General information**, try `midle` in **Importance**, `progess in` in **Status**, or `medcine` in **Field of Activity**. Expect **Middle**, **In progress** and **Medicine**, respectively.

## License

CXBox Demo is an open-source project with the [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) license
