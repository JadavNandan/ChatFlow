
import { dbPromise } from "./db";

// CREATE
export const addRecord = async ({ storeName, data }) => {
    const db = await dbPromise;
    const tx = db.transaction(storeName, "readwrite");
    const id = await tx.store.add(data);

    await tx.done;
    return id;
};

// READ - Get one record by primary key
export const getRecord = async ({ storeName, id }) => {
    const db = await dbPromise;
    return await db.get(storeName, id);
};

// READ - Get all records
export const getAllRecords = async ({ storeName }) => {
    const db = await dbPromise;
    return await db.getAll(storeName);
};

// READ - Get records using an index
export const getRecordsByIndex = async ({ storeName, indexName, value }) => {
    const db = await dbPromise;

    return await db.getAllFromIndex( storeName, indexName, value );
};

// UPDATE
export const updateRecord = async ({ storeName, id, updatedData }) => {
    const db = await dbPromise;

    const tx = db.transaction(storeName, "readwrite");

    const existingRecord = await tx.store.get(id);

    if (!existingRecord) {
        throw new Error(`Record not found: ${id}`);
    }

    const updatedRecord = { ...existingRecord, ...updatedData, id };

    await tx.store.put(updatedRecord);
    await tx.done;

    return updatedRecord;
};

// DELETE
export const deleteRecord = async ({ storeName, id }) => {
    const db = await dbPromise;
    const tx = db.transaction(storeName, "readwrite");
    const existingRecord = await tx.store.get(id);

    if (!existingRecord) {
        throw new Error(`Record not found: ${id}`);
    }

    await tx.store.delete(id);
    await tx.done;

    return true;
};
