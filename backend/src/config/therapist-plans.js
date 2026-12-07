const therapistPlans = [
    {
        key: "starter",
        name: "Starter",
        amount: 0,
        maxActiveClients: 10,
        description: "For therapists starting to organize their practice.",
        features: [
            "Online profile and appointment scheduling",
            "Client notes, payment tracking, and invoices",
            "Up to 10 active clients"
        ]
    },
    {
        key: "solo",
        name: "Solo",
        amount: 499,
        maxActiveClients: 50,
        description: "For a growing independent practice.",
        features: [
            "Everything in Starter",
            "Up to 50 active clients",
            "Monthly recurring billing"
        ]
    },
    {
        key: "practice",
        name: "Practice",
        amount: 999,
        maxActiveClients: null,
        description: "For an established therapist with a full caseload.",
        features: [
            "Everything in Solo",
            "Unlimited active clients",
            "Monthly recurring billing"
        ]
    }
];

export default therapistPlans;
