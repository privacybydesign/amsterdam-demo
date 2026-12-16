export interface ISignatureCredentialSet {
    type: string;
    value?: string | null;
}

// An attribute in a disclosure request: its id, or an object when the request puts a
// condition on it. `notNull` excludes credentials in which an optional attribute is empty.
export interface IAttributeRequest {
    type: string;
    value?: string | null;
    notNull?: boolean;
}

export type CredentialSet =
    string[] | string[][] | string[][][] | ISignatureCredentialSet[][][] | (string | IAttributeRequest)[][][];
export type CredentialSetFunction = (...args: any[]) => CredentialSet;

export interface IDemoCredentials {
    DEMO: CredentialSetFunction | CredentialSet;
    PRODUCTION: CredentialSetFunction | CredentialSet;
}

// A credential in an issuance request, with the values of its attributes.
export interface IIssuanceCredential {
    credential: string;
    attributes: { [attribute: string]: string };
}
