/* eslint-disable no-irregular-whitespace */
// Content values can be changed freely, but don't change the data structure of this file.

const content = {
    header: {
        title: `Give Yivi a try`,
        homeLink: `https://amsterdam.nl/`,
        skipLink: {
            content: `Directly to content `,
            footer: ` Directly to footer`
        }
    },
    home: {
        breadcrumbs: `- [Home](/)`,
        title: `# Discover Yivi with the help of six demos`,
        intro: `Yivi is an app you can use to prove who you are when online. Yivi offers a new way of logging in, and is different to other familiar methods like DigiD.

Try out Yivi first? Please find various demos to find out how Yivi works. Use your own details to see the demos. The City of Amsterdam will not store this data.
        `,
        requirements: {
            title: `What do you need?`,
            body: `You can do the demo&apos;s with Yivi if you have installed the Yivi app on your phone and if you have added the following details to Yivi:
- Your personal data
- Your address
- Your e-mail address
- Your telephone number\n

You can add your personal data and address to Yivi by logging in once with your DigiD at the Municipality of Nijmegen. So you won't login to the Muncipality of Amsterdam.  The Municipality of Nijmegen issues data of the Municipal Personal Records Database (Basisregistratie Personen - BRP) to all Yivi users.

## Installing Yivi
Download the Yivi app for iOS or Android:  \n
[![App Store](/assets/download-app-store.svg "Download Yivi from the App Store")](https://apps.apple.com/nl/app/irma-authenticatie/id1294092994)
[![Play Store](/assets/download-play-store.svg "Download Yivi from Play Store")](https://play.google.com/store/apps/details?id=org.irmacard.cardemu&pli=1)

Would you like to know more about Yivi?
[Go to the Yivi website](https://www.yivi.app/en)`
        },
        subtitle: `## Getting started with Yivi`,
        demo1Card: {
            title: `Demo 1: Proving your age`,
            body: `Prove that you are at least 18 or 65, but without revealing your date of birth.`
        },
        demo2Card: {
            title: `Demo 2: Ideas for your neighbourhood`,
            body: `Prove with your postcode that you live in a particular district of Amsterdam and that you are at least 18 years of age.`
        },
        demo3Card: {
            title: `Demo 3: Log in`,
            body: `Log in with your name and e-mail address.`
        },
        demo4Card: {
            title: `Demo 4: Applying for a façade garden`,
            body: `Complete a form quickly using your details.`
        },
        demo5Card: {
            title: `Demo 5: Reporting public nuisance`,
            body: `Report public nuisance and keep informed about your report by disclosing your contact information.`
        },
        demo6Card: {
            title: `Demo 6: Registration Studios and Creative Hubs`,
            body: `Register for studio space and prove that your income is below the income threshold, without sharing your income.`
        },
        demo7Card: {
            title: `Demo 7: Live voting`,
            body: `Let a room vote with an anonymous voting card. The screen counts the votes, you reveal the result, and nobody sees who voted for what.`
        },
        sidebar: {
            box: `Prove who you are with Yivi, simply and in a way that suits you
![Yivi Logo](/assets/yivi_logo.svg "Read more about Yivi")
# Why Yivi?`,
            boxLink: `https://www.amsterdam.nl/innovation/digitalisation-technology/digitalisation/yivi-new-login-method`,
            boxLabel: `Why Yivi?`
        }
    },
    demoNotification: {
        heading: `This is a demo site`,
        content: `You can find out here what you can do with the Yivi app. Your details will not be kept.`
    },
    downloadIrma: `Do you not yet have Yivi?  \n[Download Yivi](https://yivi.app/download)`,
    noSavePromise: `**The data you have just shared with Yivi will not be kept.**`,
    callToAction: `[Try the other demos](/)`,
    demoErrorAlert: {
        heading: `Nothing shared`,
        content: `You have not shared your details with the City of Amsterdam demo site.`
    },
    ieSupport: {
        breadcrumbs: `- [Home](/)`,
        content: `# Internet Explorer no longer supported
**This demo site does not work properly in Internet Explorer. You are advised to use a different browser. You are advised to change browser as quickly as possible, such as Firefox or Chrome.**
  &nbsp;

  &nbsp;

The **Give Yivi a try** website uses the most recent technology and web standards. The outdated Microsoft Internet Explorer browser is becoming less and less suitable. Supporting the browser is therefore an obstacle for the purpose of optimizing the functionality of the site.
In practical terms, the non-support of Internet Explorer means that the site would work much more slowly than in modern browsers, that pages would look different to how they have been designed, and that more complex functions (in the interactive map, for example) would not work properly.
If you are still using Internet Explorer, you are advised to change to a different browser, such as [Firefox](https://www.mozilla.org/nl/firefox/new/) or [Chrome](https://www.google.com/intl/nl_nl/chrome/). Microsoft itself [advises](https://docs.microsoft.com/nl-nl/lifecycle/faq/internet-explorer-microsoft-edge#what-is-the-lifecycle-policy-for-internet-explorer) the use of a different browser.`,
        errorAlert: {
            heading: `Please note`,
            content: `This demo site does not work properly in Internet Explorer. You are advised to use a different browser.

[What can I do?](/ie-support)`
        }
    },
    notFound: {
        title: `# Sorry, page not found`,
        content: `The page you are looking for no longer exists or has been moved. Fortunately, the Yivi demos are still here.`,
        link: `Take a look at [Give Yivi a try](/).`
    },
    demoEmptyVarsAlert: {
        heading: `Missing information`,
        content: `You have not provided all the information that is needed.  \n
The following information is missing: `
    },
    demo1: {
        breadcrumbs: `- [Home](/)
- [Demo 1: Proving your age](/leeftijd-aantonen)`,
        title: {
            noResult: `# Demo 1: Proving your age`,
            hasResult: `# Demo 1: Proving your age`
        },
        isOver18: {
            heading: `Your age`,
            content: `You have proved that you are at least 18 years of age.`
        },
        isNotOver18: {
            heading: `Your age`,
            content: `You are younger than 18.`
        },
        isOver65: {
            heading: `Your age`,
            content: `You have proved that you are at least 65 years of age.`
        },
        isNotOver65: {
            heading: `Your age`,
            content: `You are younger than 65.`
        },
        intro: `**You can use Yivi to prove your age without revealing your date of birth. You will therefore remain anonymous.**
# Give it a try
Prove you are at least 18 or 65 by using the following information to identify yourself:
- At least 18
- At least 65
      `,
        why: {
            title: 'Why is this information being requested?',
            body: '**At least 18, at least 65** The city council can grant you access to services based on your age.'
        },
        button18: `prove 18+ using Yivi`,
        button65: `prove 65+ using Yivi`,
        result: {
            title: `## What have you just done?`,
            isOver18: `- You have used Yivi to prove that you are at least 18.
- You have not provided your date of birth (or other information).`,
            isNotOver18: `- You have used Yivi to prove that you are younger than 18.
- You have not provided your date of birth (or other information).`,
            isOver65: `- You have used Yivi to prove that you are at least 65.
- You have not provided your date of birth (or other information).`,
            isNotOver65: `- You have used Yivi to prove that you are younger than 65.
- You have not provided your date of birth (or other information).`,
            whatsDifferentWithIrma: `## What is different about Yivi?  \nIf you provide your age via Yivi, the website knows whether you have reached the relevant age. You will remain anonymous.  \n  \nThis can be used for:
- Age-related access or discounts.
- Buying alcohol.
- Voting for local initiatives.
`
        },
        showQrOnMobile: {
            link18: `Show QR code to prove 18+`,
            link65: `Show QR code to prove 65+`
        }
    },

    demo2: {
        breadcrumbs: `- [Home](/)
- [Demo 2: Ideas for your neighbourhood](/ideeen-voor-uw-buurt)`,
        intro: `**With Yivi, you can prove which district you live in, and therefore contribute your input for ideas for your neighbourhood without revealing your home address and date of birth. You will therefore remain anonymous.**
# Give it a try
Prove which district you live in and that you are at least 18 years of age by identifying yourself with the following information:
- Postcode
- At least 18`,
        unproven: {
            title: `# Demo 2: Ideas for your neighbourhood`
        },
        proven: {
            title: `# Demo 2: Ideas for your neighbourhood`,
            alert: {
                title: `Your postcode and age`,
                // [] will be replaced by the wijken
                bodyAgeNegative: `You have proved that you live in [] and that you are younger than 18. You are not yet allowed to contribute input for ideas for your neighbourhood.`,
                bodyPostcodeNegative: `You have proved that you do not live in Amsterdam and that you are at least 18. You are not entitled to contribute input for ideas for any neighbourhood in Amsterdam.`,
                // [] will be replaced by the wijken
                bodyAgeAndPostcodePositive: `You have proved that you live in [] and that you are at least 18. You are entitled to contribute input for ideas for your neighbourhood.`,
                bodyAgeAndPostcodeNegative: `You have proved that you do not live in Amsterdam and that you are younger than 18. You are not entitled to contribute input for ideas for any neighbourhood in Amsterdam.`
            }
        },
        why: {
            title: `Why is this information being requested?`,
            body: `**Your postcode**  \nThe city council then knows which district you live in.\n
**At least 18**  \nThe city council then knows whether you may vote.`
        },
        button: `Prove with Yivi`,
        result: `## What have you just done?
- You have used Yivi to state what district you live in.
- You have used Yivi to state whether you are at least 18.
- You have not shared personal information, such as your name, address, or date of birth.
## What is different about Yivi?
If you provide your postcode and age via Yivi, it is known whereabouts you live and that you have reached the relevant age. You will remain anonymous.
This can be used for:
- Voting for local initiatives.
- Age-related access or discounts in your neighbourhood.
- Amenities specially for Amsterdam residents.`
    },

    demo3: {
        breadcrumbs: `- [Home](/)
- [Demo 3: Log in](/inloggen)`,
        unproven: {
            title: `# Demo 3: Log in`,
            alert: {
                title: `Your name and e-mail address`,
                body: `You can find out here what you can do with the Yivi app. Your details will not be kept.`
            },
            intro: `**Use Yivi to log into websites without first creating a username and password.**
## Give it a try
Log in with the city council by using the following information to identify yourself:
- Your full name
- Your e-mail address`,
            why: {
                title: `Why is this information being requested?`,
                body: `**Your full name**  \nThe city council would like to address you by your name.\n
**Your e-mail address**  \nIn the case of services for which the city council may not ask you for your BSN (citizen service number), you may be asked for your e-mail address to log in.`
            }
        },
        proven: {
            title: `# Demo 3: Your name and e-mail address`,
            alert: {
                title: `Your name and e-mail address`,
                body: `You have proven that you are [] and that you have access to e-mails that are sent to [].`
            }
        },
        button: `Logging in with Yivi`,
        result: `## What have you just done?
- You have used Yivi to log in.
- You have provided your e-mail address and your name via Yivi to the demo site.
## What is different about Yivi?
Logging in with Yivi is different to what you are currently used to on websites. You do not have to create a profile or share all kinds of personal information.
You do not have to create a profile or share all kinds of personal information.
- Using your e-mail address, the city council can show the details of your application or notification.
- If you share your e-mail address via Yivi, the city council can send you updates about the status of your application or notification.`
    },

    demo4: {
        breadcrumbs: `- [Home](/)
- [Demo 4: Applying for a façade garden](/geveltuin-aanvragen)`,
        unproven: {
            title: `# Demo 4: Applying for a façade garden`,
            alert: {
                title: `This is a demo`,
                body: `Your demo application will not be sent to the city council.`
            },
            intro1: `**Using Yivi, you can make an application and use information in the application that is contained in your IRMA app.**\n
**The amount of information you need to provide is reduced and the city council can be certain that it is you making the application and that the details are correct.**
## Give it a try
Do a demo application by using the following information to identify yourself:
- Full name
- Street
- House number
- Postcode
- Town/City:
- Mobile phone number
- E-mail address
`,
            why: {
                title: `Why is this information being requested?`,
                body: `**Full name**  \nThe city council would like to address you by your name.\n
**Home address**  \nThe city council needs your street, house number, and town/city in order to know which location your application relates to.\n
**Mobile phone number**  \nThe city council would like to be able to contact you if there are any questions about your application.\n
**E-mail address**  \nThe city council would like to send you an e-mail confirming your application.\n
`
            },
            intro2: `
## Using Yivi to add details
Use Yivi to add details to your demo application
`
        },
        proven: {
            title: `# Demo 4: Applying for a façade garden`,
            alert: {
                title: `Your personal and contact details`,
                body: `You have completed a form with your name, address, and contact details.`
            }
        },
        form: {
            owner: 'Are you the owner of the property where the façade garden will be?',
            required:
                'Do not forget to state whether you are the owner of the property where the façade garden will be',
            optionYes: 'Yes',
            optionNo: 'No'
        },
        button: 'Using Yivi to add details',
        result: {
            intro: `**The data you have just shared with Yivi will not be kept.\nThis is a demo; you have not actually started an application for a façade garden.**
You can find all the details of your demo application below:`,
            yourDemoRequest: `### Your demo application
Your choice  \n
:   façade garden  \n
Are you the owner of the property where the façade garden will be?  \n
:   [owner]
`,
            yourDetails: `### Your details\n
Name  \n
:   [name]  \n
Street and house number  \n
:   [street] [houseNumber]\n
Postcode and town/city  \n
:   [zipcode], [city]\n
Telephone number  \n
:   [telephone]  \n
E-mail  \n
:   [email]  \n
`,
            rest: `## What have you just done?
- You have used Yivi to fill in a form with your details.
- You have filled in a form with data from official sources. The city council knows that this information is correct and is able to process applications of this kind more quickly.
## What is different about Yivi?
If you use Yivi to complete a form, it is impossible to make any mistakes so you can be certain that the information is correct.
This can be used for:
- Applications you make using the City of Amsterdam website.
- Forms on other websites.
`
        }
    },

    demo5: {
        breadcrumbs: `- [Home](/)
- [Demo 5: Reporting public nuisance](/overlast-melden)`,
        unproven: {
            title: `# Demo 5: Reporting public nuisance`,
            intro1: `**With Yivi, you can report public nuisance using the mobile number on which you can be reached for questions and the e-mail address at which you wish to receive status updates.**\n
**You use information stored in your Yivi app. The city council can then contact you and keep you informed.**
## Give it a try
Make a demo report by using the following information to identify yourself:
- E-mail address
- Mobile phone number
`,
            why: {
                title: `Why is this information being requested?`,
                body: `**Mobile phone number**  \nThe city council can then ask you any questions it may have about what you have reported.\n
**E-mail address**  \nThe city council can keep you up to date about what you have reported. And you can also use this e-mail address to monitor progress in Mijn Amsterdam.\n
`
            },
            alert: {
                title: `This is a demo`,
                body: `Your demo notification will not be sent to the city council.`
            },
            callToAction: `## Using Yivi to add details
Add your e-mail address and/or telephone number to your demo application from Yivi.`,
            callToActionNoIRMA: `## Reporting anonymously
Make your report using Yivi, but without revealing your e-mail address or telephone number.`
        },
        proven: {
            title: `# Demo 5: Reporting public nuisance`,
            alertPhoneEmail: {
                title: `Your contact details`,
                body: `You have added your telephone number and e-mail address to a form.`
            },
            alertEmail: {
                title: `Your contact details`,
                body: `You have added your e-mail address to a form.`
            },
            alertPhone: {
                title: `Your contact details`,
                body: `You have added your telephone number to a form.`
            },
            alertNone: {
                title: `No contact details`,
                body: `You have chosen not to share any contact details.`
            }
        },
        form: {
            title: `# Demo report of public nuisance`,
            location: {
                label: `### Where is it?
Type in the closest address or click on the location on the map.`,
                mapLabel: 'Map',
                locationInputLabel: 'Location',
                required: `Do not forget to select a location.`
            },
            report: {
                label: `### What does it concern?
Do not type in any personal details in this description; this information will be asked separately.`,
                ariaLabel: `Description of the report`,
                required: 'Do not forget to describe what you are reporting.'
            },
            optionPhone: {
                label: `May we call you if we have any questions?`,
                remark: `This would help us resolve the problem more quickly or more effectively.`,
                optionYes: 'Yes',
                optionNo: 'No',
                required: 'Do not forget to state whether we can call you if we have any questions'
            },
            optionEmail: {
                label: `Would you like to be kept up to date on the progress we are making?`,
                remark: `We will send an e-mail to explain what we are doing with your report and when it will be dealt with.`,
                optionYes: 'Yes',
                optionNo: 'No',
                required: 'Do not forget to state whether you wish to be kept up to date on the progress we are making'
            }
        },
        button: 'Using Yivi to add details',
        buttonNoIRMA: 'Making a demo report',
        result: {
            intro: `**The data you have just shared with Yivi will not be kept or sent to anyone. \nThis is a demo; you have not actually reported any public nuisance.**
You can find all the details of your demo report below:`,
            yourReportBeforeMap: `### Your demo report of public nuisance\n
Location  \n
:   [location]  \n`,
            yourReportAfterMap: `
Description  \n
:   [report]  \n`,
            yourMobileNumber: `
Your telephone number  \n
:   [mobilenumber]  \n`,
            yourEmail: `
Your e-mail address  \n
:   [email]  \n`,
            rest: `## What have you just done?
- You have used Yivi to share your telephone number and/or e-mail address.
- You have made a report with your details from official sources.\n The city council knows that this information is correct and is able to process forms of this kind more quickly. \n
## What is different about Yivi?
If you use Yivi to report public nuisance, it is impossible to make any mistakes so you can be certain that the information is correct.\n
This can be used for:
- Reporting something using the City of Amsterdam website.
- Giving you access so you can monitor the progress of your report on Mijn Amsterdam.`,
            restNoIRMA: `## What have you just done?
- You have not used any details from Yivi.`,
            disclaimerError: `This is a demo; you have not actually reported any public nuisance.`
        }
    },

    demo6: {
        // Demo 6 is built with the Amsterdam Design System. Texts are plain strings;
        // only [label](url) links are interpreted.
        pageTitle: `Registration Studios and Creative Hubs`,
        brandName: `Studios and Creative Hubs`,
        skipLink: `Skip to content`,
        menu: {
            navigationLabel: `Main menu`,
            logoLinkTitle: `Go to the overview of the Yivi demos`,
            allDemos: `All demos`,
            switchLanguage: `Nederlands`,
            portfolio: `My portfolio`,
            offer: `Available studios`,
            logOut: `Log out`,
            button: `Menu`,
            show: `Show navigation menu`,
            hide: `Hide navigation menu`
        },
        demoAlert: {
            heading: `This is a demo`,
            body: `You will not create a real account and your details will not be kept. For this demo you need the following in your Yivi app:`,
            requirements: [
                `your name, your e-mail address and your mobile phone number;`,
                `the demo data [Demo Registered income](https://portal.yivi.app/attribute-index/credentials/demo/amsterdam/incomeStatement). Enter ‘yes’ for ‘Below income threshold for studios’;`,
                `to respond to a studio: the demo data [Demo CAWA test](https://portal.yivi.app/attribute-index/credentials/demo/amsterdam/cawaTest) or [Demo CAWA plus test](https://portal.yivi.app/attribute-index/credentials/demo/amsterdam/cawaPlusTest), with the result ‘Positive’.`
            ],
            credentialSource: `Load data from`,
            credentialSourceDemo: `demo`,
            credentialSourceProduction: `production`
        },
        start: {
            title: `Registration Studios and Creative Hubs`,
            how: {
                heading: `How can you respond to studio space?`,
                body: `You need an account with Studios and Creative Hubs (Ateliers en Broedplaatsen). You create the account here. The available studio space is listed on Makelpunt. Assessment criteria apply to be eligible for studio space.`
            },
            costs: {
                heading: `Costs`,
                body: `An account for Studios and Creative Hubs costs € 25.00 for a period of 5 years.`
            },
            register: {
                heading: `Registering`,
                body: `Register with your personal and contact details and with proof that your annual income is below the income threshold.`
            },
            why: {
                title: `Why are these details requested?`,
                personal: {
                    heading: `Personal details`,
                    body: [`The City of Amsterdam then knows for certain that it is you.`]
                },
                contact: {
                    heading: `Contact details`,
                    body: [
                        `The e-mail address is your username and cannot be changed afterwards.`,
                        `We use your telephone number if we have questions about your application.`
                    ]
                },
                income: {
                    heading: `Annual income`,
                    body: [
                        `To be eligible for a studio, your income may not be higher than € 51,537 (price level 2026). You prove this with your annual income according to the Tax and Customs Administration.`,
                        `With Yivi you only share that your income is lower than this threshold. You do not share how much you earn exactly.`
                    ]
                }
            },
            optionYivi: {
                heading: `Option 1: Share details with Yivi`,
                body: `Use the Yivi app and share the requested details. We then no longer need to check your details. You can respond to studios straight away.`,
                minimisation: `You do not share your income, only that it is lower than € 51,537.`,
                button: `Enter details with Yivi`,
                noYivi: `Do you not yet have Yivi? Go to [Download Yivi](https://yivi.app/download) or read the explanation: [What is Yivi?](/registratie-ateliers-en-broedplaatsen/wat-is-yivi)`
            },
            optionManual: {
                heading: `Option 2: Enter details yourself`,
                body: `Enter your details yourself. We check them first. Your application will be handled within 5 working days. After that you can respond to all studios.`,
                button: `Enter all details yourself`
            },
            login: {
                heading: `Log in`,
                body: `If you already have an account, please log in.`,
                link: `Log in to Studios and Creative Hubs`
            }
        },
        dialog: {
            heading: `Identify yourself`,
            intro: `Take the following steps:`,
            scan: `Scan the QR code below with your Yivi app.`,
            openApp: `Open your Yivi app with the button below.`,
            shareRegistration: `Choose in your Yivi app whether you want to share the requested details for a registration for Studios and Creative Hubs.`,
            shareLogin: `Choose in your Yivi app whether you want to share your e-mail address to log in to Studios and Creative Hubs.`,
            shareIncome: `Choose in your Yivi app whether you want to share that your income is below the income threshold.`,
            shareTest: `Choose in your Yivi app whether you want to share your test result to respond to this studio.`,
            close: `Close`,
            cancel: `Cancel`
        },
        cancelled: {
            heading: `Nothing shared`,
            body: `You have not shared your details. You can try again.`
        },
        error: {
            registrationHeading: `Registration failed`,
            registrationIntro: `The registration has failed. This can have several causes:`,
            responseHeading: `Responding failed`,
            responseIntro: `Responding to this studio has failed. This can have several causes:`,
            loginHeading: `Logging in failed`,
            loginIntro: `Logging in with Yivi has failed. This can have several causes:`,
            incomeHeading: `Income test failed`,
            incomeIntro: `Testing your income has failed. This can have several causes:`,
            causes: [`The network connection was temporarily lost.`, `The application is temporarily unavailable.`],
            outro: `You can try to send your details again. Does the problem persist? Then please contact Studios and Creative Hubs.`
        },
        confirmation: {
            title: `Confirmation`,
            alert: {
                heading: `Registration received`,
                body: `Your application for access to Studios and Creative Hubs has been granted. Your income meets the conditions. That completes your income test, which is valid for a year. After paying the registration fee you can log in straight away.`
            },
            shared: {
                heading: `You have shared these details`,
                name: `Name`,
                email: `E-mail address`,
                phone: `Mobile phone number`,
                income: `Annual income`,
                incomeBelow: `Lower than € 51,537`,
                incomeYear: `[] (income for [])`,
                notShared: `You have not shared how much you earn exactly. The City of Amsterdam only knows that your income is lower than the income threshold.`,
                notStored: `This is a demo: the details you have shared will not be kept.`
            },
            payment: {
                heading: `Access after payment`,
                body: `You can use Studios and Creative Hubs once you have paid the registration fee. The registration fee is € 25 and is valid for 5 years. This is how it works:`,
                steps: [
                    `You pay the registration fee with iDEAL or credit card. You can pay straight away by choosing ‘Pay registration fee’.`,
                    `The payment is processed by our payment provider.`,
                    `After payment you can log in straight away and respond to the available studios.`
                ],
                warning: `Please note: if you do not pay the registration fee, your details will be deleted immediately.`,
                button: `Pay registration fee`,
                demoNote: `You do not pay anything in this demo. You continue directly to the available studios.`
            }
        },
        incomeCheck: {
            title: `Income test`,
            tooHigh: {
                heading: `Income higher than the norm`,
                studiosHeading: `Studios`,
                studiosBody: `For the studios, your income (verzamelinkomen) may not be higher than € 51,537. Was your income over the past year higher than € 51,537? Then you may average the income over the three preceding years. You meet the income requirement if your average income over the past three years is lower than € 51,537.`,
                housingHeading: `Studio homes`,
                housingBody: `Studio homes are allocated according to income.`
            },
            notProven: {
                heading: `Income threshold not proven`,
                body: `The details you have shared do not show that your income is lower than € 51,537.`
            },
            sharedAbove: `You have shared with Yivi that your income is not lower than € 51,537.`,
            shared: `You have shared with Yivi: ‘[]’.`,
            sharedNothing: `You have not shared an income threshold.`,
            demoHint: `This is a demo. Would you like to complete the registration? Then load the demo data [Demo Registered income](https://portal.yivi.app/attribute-index/credentials/demo/amsterdam/incomeStatement) again and enter ‘yes’ for ‘Below income threshold for studios’.`,
            button: `Try again`
        },
        manual: {
            title: `Income test`,
            demoNote: {
                heading: `This is a demo`,
                body: `In this demo we skip entering your personal and contact details. You only complete the income test.`
            },
            income: {
                heading: `Income`,
                body: `You can make use of studios if your income (verzamelinkomen) is lower than the norm: € 51,537 (price level 2026). After the registration you can prove this with an income statement from the Tax and Customs Administration.`,
                legend: `Is your income lower or higher than the norm?`,
                lower: `My income is lower than the norm`,
                higher: `My income is higher than the norm`,
                required: `Choose whether your income is lower or higher than the norm.`
            },
            submit: `Send registration`,
            back: `Back`
        },
        manualDone: {
            title: `Confirmation`,
            alert: {
                heading: `Registration received`,
                body: `We check your details first. Your application will be handled within 5 working days. After that you can respond to all studios.`
            },
            difference: {
                heading: `What is the difference with Yivi?`,
                items: [
                    `You still have to send an income statement from the Tax and Customs Administration. It states your full income. With Yivi you only share that your income is lower than the income threshold.`,
                    `An employee checks your details. That takes up to 5 working days. With Yivi it is immediately certain that your details are correct and you can respond to studios straight away.`
                ]
            },
            notStored: `This is a demo: no registration has been sent.`,
            button: `Try it with Yivi`
        },
        login: {
            title: `Welcome to Studios and Creative Hubs`,
            heading: `Log in`,
            intro: `Log in to get access to your portfolio.`,
            yivi: {
                heading: `Log in with Yivi`,
                body: `Use your Yivi app to log in. You only share your e-mail address.`,
                button: `Log in with Yivi`
            },
            email: {
                heading: `Log in with e-mail address`,
                body: `Log in with your e-mail address and password and your authentication app.`,
                button: `Log in with e-mail address`,
                notInDemo: {
                    heading: `Not in this demo`,
                    body: `Logging in with e-mail address and password is not part of this demo. Use Yivi.`
                }
            },
            register: {
                heading: `Register`,
                body: `Do you not have an account yet? Then register first.`,
                link: `Registration Studios and Creative Hubs`
            }
        },
        portfolio: {
            title: `My portfolio`,
            breadcrumb: {
                label: `Breadcrumb`,
                home: `Home`
            },
            intro: `This is your portfolio, in which you can show your artistic qualities and ambitions.`,
            create: {
                heading: `Create your portfolio`,
                body: `Show your work in your portfolio. Add your artworks, CV and recognitions and give insight into your artistic ambitions.`,
                demoNote: `You cannot fill your portfolio in this demo.`
            },
            income: {
                todo: {
                    heading: `Have your income tested`,
                    body: `You do not have a valid income test. An income test is valid for a year; after that you prove your income again. Without a valid income test you cannot respond to studios and you are not eligible for a contract renewal.`,
                    yivi: `With Yivi you prove that your income is lower than € 51,537. You do not share how much you earn exactly.`,
                    button: `Test income with Yivi`,
                    retry: `Test income again`,
                    demoNote: `This is a demo: your income test is not stored. It is only known as long as you do not close or reload this page.`
                },
                done: {
                    heading: `Your income has been tested`,
                    body: `Your income is lower than € 51,537. The income test is valid up to and including []; after that you prove your income again. You can respond to studios.`,
                    link: `View the available studios`
                }
            },
            status: {
                profile: `Profile status`,
                empty: `Not filled yet`,
                tests: `Test status`
            },
            sections: {
                featured: `Featured artwork`,
                ambitions: `Artistic ambitions`,
                productions: `Productions and presentations`,
                cv: `Art-related CV`,
                recognitions: `Recognitions`,
                attachment: `Extra attachment`
            },
            add: `Add`,
            addOf: `([] of [])`
        },
        whatIsYivi: {
            back: `Back`,
            title: `Yivi: only share the details that are needed`,
            imageAlt: `Someone uses the Yivi app on a phone to scan a QR code on the screen of a laptop.`,
            intro: `If you want to arrange something online with the municipality, you often have to log in with DigiD. You then share all kinds of personal details to prove who you are. That is not always necessary. The City of Amsterdam finds it important that you protect your privacy as much as possible when logging in. This is possible with Yivi: an app with which you only share the details that are really needed.`,
            what: {
                heading: `What is Yivi?`,
                body: [
                    `Yivi is an app that you can install on your mobile phone. With Yivi you can prove who you are without sharing unnecessary details about yourself. You always see what an organisation wants to know about you. Sometimes it is enough to show that you live or work in Amsterdam, for example when you can have a say about the city. In other cases more personal details are needed, such as your citizen service number or date of birth. Your details are stored safely behind a PIN on your phone, and only on your phone.`,
                    `Yivi was developed by the Privacy by Design Foundation. Watch the animation and discover how Yivi protects your privacy.`
                ],
                video: `Watch the animation about Yivi on Vimeo`,
                videoUrl: `https://vimeo.com/810896583/8f7e5cafe4`
            },
            differences: {
                heading: `Differences between Yivi and DigiD`,
                intro: `These are the most important differences:`,
                items: [
                    `With Yivi you see which details are requested from you when you log in. With DigiD you do not see this.`,
                    `With Yivi you can share different details, such as your e-mail address or home address and, if necessary, your citizen service number. This is different from DigiD: with DigiD you always share your citizen service number.`,
                    `Your details are only stored on your phone.`
                ]
            },
            more: {
                heading: `Would you like to know more about Yivi?`,
                body: `Go [to the Yivi website](https://yivi.app/en).`
            }
        },
        offer: {
            title: `Responding to a studio`,
            demoNote: {
                heading: `This is a demo`,
                afterPayment: `You have not paid anything. You are now logged in with the e-mail address from your registration.`
            },
            incomeRequired: {
                heading: `No valid income test`,
                body: `Without a valid income test you cannot respond to studios.`,
                link: `Have your income tested in your portfolio`
            },
            intro: `The available studio space is listed on Makelpunt. A test applies to every studio. With Yivi you prove that you have a positive test result. You then do not have to send any proof.`,
            status: {
                heading: `Test status`,
                income: `Income test`,
                proven: `Proven`,
                provenUntil: `Proven, valid up to and including []`,
                notProven: `Not yet proven`
            },
            tests: {
                cawa: `CAWA test`,
                cawaPlus: `CAWA plus test`
            },
            studios: {
                heading: `Examples of available studios`,
                cawa: {
                    heading: `Studio in a creative hub`,
                    requirement: `For this studio you must meet the CAWA test.`
                },
                cawaPlus: {
                    heading: `Studio of the City of Amsterdam`,
                    requirement: `For this studio you must meet the CAWA plus test.`
                },
                portfolio: `Make sure your portfolio is up to date before you respond.`,
                button: `Respond to this studio`
            },
            result: {
                success: {
                    heading: `Response received`,
                    body: `You have proven that you have a positive result for the [].`,
                    validUntil: `This test is valid up to and including [].`,
                    notSent: `This is a demo: your response has not been sent.`
                },
                negative: {
                    heading: `Responding not possible`,
                    body: `Your result for the [] is ‘[]’. For this studio you need a positive result.`,
                    bodyNoResult: `You have not shared a result for the []. For this studio you need a positive result.`
                },
                expired: {
                    heading: `Test no longer valid`,
                    body: `Your [] was valid up to and including []. For this studio you need a valid test.`
                }
            },
            restart: `Start again`,
            otherDemos: `Try the other demos`
        },
        footer: {
            contactHeading: `Contact`,
            contactBody: `Do you have a question and can you not find the answer on this website? Then please contact Studios and Creative Hubs.`,
            contactLink: `Contact details and opening hours`,
            contactUrl: `https://www.amsterdam.nl/en/contact/`,
            menuHeading: `About this website`,
            menu: [
                {
                    label: `About this site`,
                    href: `https://www.amsterdam.nl/en/general-items/items-footer/about-website/`
                },
                {
                    label: `Privacy`,
                    href: `https://www.amsterdam.nl/en/general-items/items-footer/privacy-city-of-amsterdam/`
                },
                { label: `Accessibility`, href: `/toegankelijkheidsverklaring` },
                { label: `Cookies on this site`, href: `/cookies` }
            ]
        }
    },

    demo7: {
        // Demo 7 is built with the Amsterdam Design System. Texts are plain strings;
        // only [label](url) links are interpreted.
        pageTitle: `Live voting`,
        brandName: `Live voting`,
        skipLink: `Skip to content`,
        menu: {
            navigationLabel: `Main menu`,
            logoLinkTitle: `Go to the overview of the Yivi demos`,
            newPoll: `New poll`,
            allDemos: `All demos`,
            switchLanguage: `Nederlands`,
            button: `Menu`,
            show: `Show navigation menu`,
            hide: `Hide navigation menu`
        },
        footerMenu: {
            heading: `About this website`,
            links: [
                {
                    label: `About this site`,
                    href: `https://www.amsterdam.nl/en/general-items/items-footer/about-website/`
                },
                {
                    label: `Privacy`,
                    href: `https://www.amsterdam.nl/en/general-items/items-footer/privacy-city-of-amsterdam/`
                },
                { label: `Accessibility`, href: `/toegankelijkheidsverklaring` },
                { label: `Cookies on this site`, href: `/cookies` }
            ]
        },
        demoAlert: {
            heading: `This is a demo`,
            body: `The voting card is a demo card and the result does not count for anything. Polls are not stored: they are gone after a restart of this website. To vote, people only need the Yivi app.`
        },
        start: {
            title: `Live voting with an anonymous voting card`,
            intro: `Let a room vote live with Yivi. Everyone gets a voting card in the Yivi app and signs a choice with it. The screen counts the votes and you reveal the result when you want. Nobody can see who voted for what.`,
            form: {
                heading: `Start a poll`,
                question: `Question`,
                options: `Answers`,
                optionsHint: `two to six`,
                option: `Answer []`,
                addOption: `Add an answer`,
                removeOption: `Remove answer []`,
                submit: `Start poll`,
                errorPrefix: `Input error`,
                questionMissing: `Enter a question.`,
                optionsMissing: `Enter at least two different answers.`,
                failed: {
                    heading: `The poll was not started`,
                    body: `Something went wrong. Please try again.`
                },
                exampleQuestion: `Would you want to vote with Yivi in an election?`,
                exampleOptions: [`Yes`, `No`, `I don’t know yet`]
            }
        },
        explanation: {
            how: {
                heading: `How does it work?`,
                steps: [
                    {
                        title: `Get a voting card.`,
                        body: `Every voter gets a voting card in the Yivi app. The card holds an anonymous voting number.`
                    },
                    {
                        title: `Vote.`,
                        body: `The voter picks an answer and signs that choice with the voting card. Only the voting number is shared.`
                    },
                    {
                        title: `Check.`,
                        body: `Once the result is revealed, the ballot box is public. Everyone can look up whether their own voting number is in it, with the right choice.`
                    }
                ]
            },
            why: {
                heading: `Why is this anonymous?`,
                body: [
                    `The voting number is made while the voting card is issued. The Yivi app and the issuer each pick a random part, and only the app knows the sum. The issuer signs the voting card without seeing the voting number. This is called random blind issuance.`,
                    `In a real election the issuer first checks whether someone is allowed to vote. The issuer then knows who got a voting card, but not which voting number is on it. The ballot box sees the voting number and the choice, but not whose voting card it is. Neither of them can link a vote to a person.`,
                    `This demo has no such check: everyone gets a voting card, and whoever wants to can get more than one.`
                ]
            }
        },
        screen: {
            join: {
                camera: `Scan with the camera of your phone`,
                notYivi: `Regular QR code, not a Yivi QR code`,
                qrAlt: `QR code with the address of this poll`,
                address: `Or go to`,
                after: `The scanner in the Yivi app does not recognise this code. On the page that opens, you vote with the Yivi app.`
            },
            closed: {
                heading: `The poll is closed`,
                body: `Voting is no longer possible.`
            },
            counter: {
                heading: `Votes cast`,
                hidden: `The result stays hidden until it is revealed.`
            },
            results: { open: `Current result`, closed: `Result` },
            stats: { cards: `Voting cards issued`, votes: `Votes cast` },
            controls: {
                reveal: `Reveal the result`,
                hide: `Hide the result`,
                close: `Close poll`,
                reopen: `Reopen poll`,
                failed: {
                    heading: `That did not work`,
                    body: `The poll was not changed. Please try again.`
                }
            },
            ballotBox: `View the ballot box`,
            explanation: `How does it work, and why is it anonymous?`
        },
        results: {
            vote: `[] vote`,
            votes: `[] votes`,
            own: `(your vote)`
        },
        ballotBox: {
            body: `Every row is one vote: the anonymous voting number of a voting card and the choice that was signed with it. Your own voting number is on your voting card in the Yivi app. The list is ordered by voting number, not by the order in which the votes came in.`,
            code: `Voting number`,
            choice: `Choice`,
            own: `(your vote)`,
            empty: `Nobody has voted yet.`,
            failed: `The ballot box could not be fetched.`,
            refresh: `Refresh the ballot box`
        },
        vote: {
            overline: `Live poll`,
            card: {
                heading: `Step 1 of 2: get your voting card`,
                body: `You get a voting card in your Yivi app, with an anonymous voting number on it. That number is made on your phone: we do not get to see it when the card is issued.`,
                button: `Get voting card with Yivi`,
                noYivi: `Don’t have Yivi yet? [Download the Yivi app](https://yivi.app/download).`,
                haveCard: `Already have a voting card for this poll?`,
                skip: `Continue to voting`
            },
            choice: {
                heading: `Step 2 of 2: cast your vote`,
                legend: `Your choice`,
                body: `You sign your choice with your voting card. You only share the voting number, not who you are.`,
                button: `Vote with Yivi`,
                errorPrefix: `Input error`,
                missing: `Choose an answer.`,
                noCard: `No voting card for this poll yet?`,
                getCard: `Get a voting card first`
            },
            done: {
                heading: `Your vote has been counted`,
                body: `You voted: [].`,
                repeatedHeading: `This voting card has already been used`,
                repeatedBody: `A voting card counts once. Your earlier vote stands: [].`,
                codeHeading: `Your anonymous voting number`,
                codeBody: `This number is also on your voting card in the Yivi app. Once the result is revealed, you can look it up in the ballot box to check that your vote was counted.`
            },
            closed: {
                heading: `The poll is closed`,
                body: `You can no longer vote.`
            },
            hidden: {
                heading: `The result will follow`,
                body: `The result appears here as soon as it is revealed on the screen.`,
                vote: `So far [] vote has been cast.`,
                votes: `So far [] votes have been cast.`
            },
            cancelled: {
                heading: `Not completed`,
                card: `You did not finish getting the voting card in the Yivi app. Please try again.`,
                vote: `You did not sign your vote in the Yivi app. No voting card for this poll yet? Then get one first.`
            },
            error: {
                heading: `Something went wrong`,
                body: `The connection with Yivi failed. Please try again.`
            },
            invalid: {
                heading: `Your vote was not counted`,
                body: `Signing with your voting card failed. Please try again.`
            },
            results: { open: `Current result`, closed: `Result` },
            ballotBox: `View the ballot box`,
            explanation: `How does it work, and why is it anonymous?`
        },
        dialog: {
            close: `Close`,
            cancel: `Cancel`,
            scan: `Scan the QR code below with your Yivi app.`,
            openApp: `Open your Yivi app with the button below.`,
            comeBack: `Then come back to this page.`,
            card: {
                heading: `Get voting card`,
                intro: `Take the following steps:`,
                appStep: `Choose in your Yivi app whether you want to receive the voting card.`
            },
            vote: {
                heading: `Sign vote`,
                intro: `Take the following steps:`,
                appStep: `Check your choice in your Yivi app and sign it with your voting card.`
            }
        },
        notFound: {
            heading: `This poll does not exist (any more)`,
            body: `Polls are not stored. Check the address, or start a new poll.`,
            link: `Start a poll`
        },
        unreachable: {
            heading: `The poll cannot be reached`,
            body: `The poll could not be fetched. Check your internet connection and reload the page.`
        }
    },

    showQrOnMobile: {
        label: `Do you have Yivi on another device?`,
        link: `Show QR code`
    },

    cookies: {
        breadcrumbs: `- [Home](/)
- [Cookies](/cookies)`,
        intro: `# Cookies on this site and privacy
**A cookie is a small file that is sent with pages on this website and stored on your computer by your browser. We use cookies to enable the website to function properly and to help us monitor how the website is used.**`,
        explanation: {
            title: `How do cookies work?`,
            body: `There are three types of cookie.
### Functional cookies
These cookies are needed to allow the website to function and to store settings and preferences during each visit to the website. Examples include language settings or completed fields on a form.
### Analytic cookies
These cookies show how you use the website. This tells us which parts of the website you are interested in and which not, whether the website is working properly, and how we can improve the website.
### Third-party website cookies
Some parts of the website contain links to third-party websites. This involves useful little extras, such as a Google map with an interactive route description, a Facebook ‘like’ button, or the option to Retweet something. Thanks to these cookies, the website you are visiting ‘knows’ if you are logged into Google, Facebook, or Twitter.
        `
        },
        list: `
Below is a summary of the cookies used with this website.
### SiteImprove
The 'AWSELB / AWSELBCOR' and 'nmstat' cookies are placed by SiteImprove. We use these statistical services to see which pages are visited. The data in the cookies are anonymized and cannot therefore be traced to a particular person.
### Font licences
A number of cookies are used to check the use of fonts and their associated licences.
### Campaign ID for feedback form
We store a campaign ID in localStorage for the feedback form.
This means we can ask you once for feedback, after going through a demo.
`,
        delete: {
            title: `Delete cookies`,
            body: `You can delete cookies using your browser settings. You can also use your browser settings to exclude cookies completely, or partly. You can find more information about cookies and how to deactivate them at [veiliginternetten.nl](https://www.veiliginternetten.nl). For professionals: [National Cyber Security Centre](https://www.ncsc.nl/).`
        },
        outro: `[Back to the homepage](/)`
    },

    a11y: {
        breadcrumbs: `- [Home](/)
- [Accessibility statement](/toegankelijkheidsverklaring)`,
        intro: `# Complete accessibility statement
**The City of Amsterdam would like everyone to be able to use the ‘Give IRMA a try’ website.**`,
        article: `
## Accessible ‘Give Yivi a try’
Everyone should be able to use local and central government websites. This is what we are aiming to achieve, by making ‘Give Yivi a try’ accessible to everyone, and keeping it that way:
- We are developing ‘Give Yivi a try’ in partnership with you, the people of Amsterdam.
- We regularly carry out user surveys and test the accessibility of ‘Give Yivi a try’.
- We resolve any problem areas.
- Our employees keep their knowledge about accessibility up to date.
## Areas that are not yet accessible
- If style sheets are deactivated, the Yivi QR code appears at the bottom of the page. In that case, the QR code can only get focus using the keyboard.
- In the Usabilla feedback panel, the ‘Powered by GetFeedback’ text is lacking a 'UK’ language attribute.
- In the Usabilla feedback panel, ‘Reporting something specific’ is not clearly recognizable for a screen reader.\n
Have you found a page that you cannot read or use? Please let us know, using our [contact form](https://formulieren.amsterdam.nl/TripleForms/DirectRegelen/formulier/nl-NL/evAmsterdam/Klachtenformulier.aspx).
## What can you expect from us?
- You will receive confirmation of receipt within five working days.
- We will inform you about our progress and the outcome.
- Your request will be dealt with within three weeks.\n
## Enforcement procedure
Are you dissatisfied about how your question or complaint has been dealt with? Or have we not responded on time?
If so, you can get in touch using the [National ombudsman complaints form](https://www.nationaleombudsman.nl/klacht-indienen/uw-klacht).
## Accessibility statement
The ‘Give Yivi a try’ website is in partial compliance with the Decree on Digital Accessibility of the Government.
The accessibility statement is available in the [Register van toegankelijkheidsverklaringen (register of accessibility statements)](https://www.toegankelijkheidsverklaring.nl/register/4096).
This statement is based on the [‘Give Yivi a try’ accessibility check](/assets/toegankelijkheidscheck_website_Probeer_IRMA_uit.pdf). This check includes all WCAG 2.1 success criteria on which this website has been tested.
`
    },

    responsiveImages: {
        home: { src: 'home', alt: 'User opens QR code scanner on phone.' },
        demo1: {
            header: { src: 'leeftijd', alt: 'Street scene; a terrace' },
            isOver18: { src: 'ouder-dan-18', alt: 'Photo of people in a bar' },
            isNotOver18: {
                src: 'jonger-dan-18',
                alt: 'Photo of a square with children'
            },
            isOver65: {
                src: 'ouder-dan-65',
                alt: 'Photo of senior citizens dancing'
            },
            isNotOver65: {
                src: 'jonger-dan-65',
                alt: 'Street scene; adults cycling'
            }
        },
        demo2: {
            header: { src: 'ideeen-voor-buurt', alt: 'Street with girls singing' },
            headerWithWijk: { src: '', alt: 'Photo from []' },
            headerWithAmsterdam: {
                src: 'amsterdam-algemeen',
                alt: 'Photo of Central Station'
            },
            postcodeNegative: {
                src: 'niet-amsterdammer-18plus',
                alt: 'Photo of relocation to Amsterdam'
            },
            ageAndPostcodeNegative: {
                src: 'niet-amsterdammer-18min',
                alt: 'Photo of children looking at a house in Amsterdam'
            }
        },
        demo3: {
            header: {
                src: 'inloggen',
                alt: 'User opens images of Amsterdam on tablet'
            },
            headerResult: {
                src: 'inloggen',
                alt: 'User opens images of Amsterdam on tablet'
            }
        },
        demo4: {
            header: { src: 'geveltuin', alt: 'Photo of façade garden in street' },
            headerResult: {
                src: 'geveltuin-overzicht',
                alt: 'Photo of façade garden in street'
            }
        },
        demo5: {
            header: {
                src: 'overlast-melden-straatafval',
                alt: 'Photo of street litter'
            },
            headerResult: {
                src: 'overlast-melden-bloembakken',
                alt: 'Photo of underground waste containers'
            }
        },
        demo6: {
            header: { src: 'wijken/westelijk-havengebied', alt: 'Photo of a work of art in public space' }
        },
        demo7: {
            header: { src: 'amsterdam-algemeen', alt: 'Photo of Central Station' }
        }
    },

    footer: {
        column1: `# Contact
Do you have a question to which you cannot find the answer on this website? Then please get in touch.
- [Contact form](https://formulieren.amsterdam.nl/tripleforms/DirectRegelen/formulier/nl-NL/evAmsterdam/Klachtenformulier.aspx)
- [Call phone number 14 020](tel:14020)  \n> Monday to Friday, from 08.00 to 18.00
- [Contact details and opening hours](https://www.amsterdam.nl/contact/)`,
        column2: `# Follow the City of Amsterdam
- [Newsletter amsterdam.nl](https://action.spike.email/104050/Subscribe/9f53558f-601d-4db8-97d6-a78bccd6e39d?culture=nl-NL)
- [Twitter](https://twitter.com/AmsterdamNL)
- [Facebook](https://www.facebook.com/gemeenteamsterdam)
- [Instagram](https://www.instagram.com/gemeenteamsterdam/)
- [LinkedIn](https://www.linkedin.com/company/gemeente-amsterdam)
- [Werkenbij](https://www.amsterdam.nl/bestuur-organisatie/werkenbij/)`,
        column3: `# What is there to do in Amsterdam?
Information about tourism, culture, nightlife, events, and more can be found at [I amsterdam](https://www.iamsterdam.com/nl)`,
        bottom: `[About this site](https://www.amsterdam.nl/en/general-items/items-footer/about-website/)
[Privacy](https://www.amsterdam.nl/en/general-items/items-footer/privacy-city-of-amsterdam/)
[Accessibility](/toegankelijkheidsverklaring)
[Cookies on this site](/cookies)`
    },

    qrcode: {
        title: '### Identify yourself',
        steps: `Follow these steps: \n
1. Scan the QR code below with your Yivi app.  \n
2. In your Yivi app, select whether you would like to share the requested details.`,
        button: `Logging in with Yivi`,
        close: 'Close',
        counter: 'This QR code is valid for [].',
        minute: 'minute',
        minutePlural: 'minutes',
        second: 'second',
        secondPlural: 'seconds'
    },
    translatedIrmaAttributes: {
        name: 'name',
        fullname: 'full name',
        street: 'street',
        housenumber: 'house number',
        city: 'city/town',
        zipcode: 'postcode',
        email: 'e-mail',
        telephone: 'mobile telephone number',
        over18: 'at least 18'
    }
};

export default content;
