# EntityLens reference data

The shared package accepts uppercase strings. Keep leading zeros. Unknown industry codes yield an empty array. Multiple results are candidates from separate editions. A class result is broader than an exact subclass. The 17110 example uses NIC 1998 class 1711 only. These lookups cannot establish registration, current business activity or a definitive classification edition.

## Rebuilding industry data

Download [NIC 1998](https://mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic98_7may08.pdf) and [NIC 2008](https://mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2008_17apr09.pdf) into a temporary directory. From that directory run:

    pdftotext -raw nic98_7may08.pdf nic98_7may08.raw
    pdftotext -raw nic_2008_17apr09.pdf nic_2008_17apr09.raw

From the project root run:

    node shared/scripts/import-nic.js <temporary-directory>
    npm test

The importer shortens explanatory notes, repairs text extraction artifacts and uses the [MSME NIC table](https://pmegp.msme.gov.in/Documents/UserManual/NIC_Codes_Updated.pdf) for 20303, 60200, 65200, 84230, 85494 and 96093 through 96098. Snapshots contain 1,021 and 1,302 entries respectively. These are partial reference tables. Tests check extraction integrity and selected examples, not every meaning. Review changes before refreshing.

## CIN references

The supplied cin.pdf provided the baseline layout, OPC, state list and alternative spellings. The [ASI manual](https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_instruction_manual_1.pdf) section 3.3.3 provides ownership codes including GAP (public) and GAT (private).

The [MCA Telangana notice](https://www.mca.gov.in/Ministry/pdf/Monthly_Newsletter_June_2014.pdf) documents TG. Examples include [UR in Uttarakhand](https://www.mankindpharma.com/wp-content/uploads/2024/12/mahananda-spa-and-resorts-private-limited-1721217232.pdf), [LH in Ladakh](https://cdnbbsr.s3waas.gov.in/s395192c98732387165bf8e396c0f2dad2/uploads/2026/10/202610291816992114.pdf) and [DN in the merged territory](https://www.wrpc.gov.in/allfile/300120251511403761sum1.pdf). DN uses the current territory label. DD retains the historical label. State and company lists are working references, not exhaustive MCA registries. OD, TS, UK and UT are hints from the supplied PDF and have not been confirmed as CIN codes.
